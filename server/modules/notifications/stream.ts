import "server-only"

import { setTimeout as sleep } from "node:timers/promises"

import { requireUserInBackground } from "@/server/modules/auth/session"
import { getNotificationSignature } from "@/server/modules/notifications/inbox"

const CHECK_EVERY_MS = 3_000
// A comment line now and then, so a proxy does not close a silent connection.
const HEARTBEAT_EVERY_MS = 15_000

// The server waits for open responses before it exits, and a stream would never end on its own.
const globalForShutdown = globalThis as unknown as { streamShutdown?: AbortSignal }

function shutdownSignal(): AbortSignal {
  if (!globalForShutdown.streamShutdown) {
    const controller = new AbortController()
    process.once("SIGTERM", () => controller.abort())
    process.once("SIGINT", () => controller.abort())
    globalForShutdown.streamShutdown = controller.signal
  }
  return globalForShutdown.streamShutdown
}

// Server-Sent Events. It sends no data about tickets, only "your notifications changed";
// the browser then asks for the list. Every round checks the session again (without extending it),
// so signing out, deactivation, a role change or the idle limit ends the connection.
export function notificationStream(request: Request): ReadableStream<Uint8Array> {
  const stopped = new AbortController()
  const stop = () => stopped.abort()
  request.signal.addEventListener("abort", stop)
  // Gone (the browser left) or the server is stopping; only in the second case the stream is still ours to close.
  const ended = AbortSignal.any([stopped.signal, shutdownSignal()])
  const encoder = new TextEncoder()

  return new ReadableStream({
    start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text))

      async function run() {
        let last = ""
        let quietSince = Date.now()
        send("retry: 5000\n\n")
        while (!ended.aborted) {
          const user = await requireUserInBackground(request.headers)
          const signature = await getNotificationSignature(user.id)
          if (ended.aborted) break
          if (signature !== last) {
            last = signature
            quietSince = Date.now()
            send(`data: ${signature}\n\n`)
          } else if (Date.now() - quietSince >= HEARTBEAT_EVERY_MS) {
            quietSince = Date.now()
            send(": ping\n\n")
          }
          await sleep(CHECK_EVERY_MS, undefined, { signal: ended })
        }
      }

      // Not awaited: `start` has to return for the response to begin.
      run()
        .catch((error) => {
          const expected = ended.aborted || error?.code === "UNAUTHENTICATED"
          if (!expected) console.error(error)
        })
        .finally(() => {
          request.signal.removeEventListener("abort", stop)
          // After `cancel` the stream is already closed.
          if (!stopped.signal.aborted) controller.close()
        })
    },
    cancel: stop,
  })
}
