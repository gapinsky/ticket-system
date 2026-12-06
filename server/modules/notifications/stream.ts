import "server-only"

import { setTimeout as sleep } from "node:timers/promises"

import { requireUserInBackground } from "@/server/modules/auth/session"
import { getNotificationSignature } from "@/server/modules/notifications/inbox"

const CHECK_EVERY_MS = 3_000
// A comment line now and then, so a proxy does not close a silent connection.
const HEARTBEAT_EVERY_MS = 15_000

// Server-Sent Events. It sends no data about tickets, only "your notifications changed";
// the browser then asks for the list. Every round checks the session again (without extending it),
// so signing out, deactivation, a role change or the idle limit ends the connection.
export function notificationStream(request: Request): ReadableStream<Uint8Array> {
  const stopped = new AbortController()
  const stop = () => stopped.abort()
  request.signal.addEventListener("abort", stop)
  const encoder = new TextEncoder()

  return new ReadableStream({
    start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text))

      async function run() {
        let last = ""
        let quietSince = Date.now()
        send("retry: 5000\n\n")
        while (!stopped.signal.aborted) {
          const user = await requireUserInBackground(request.headers)
          const signature = await getNotificationSignature(user.id)
          if (stopped.signal.aborted) break
          if (signature !== last) {
            last = signature
            quietSince = Date.now()
            send(`data: ${signature}\n\n`)
          } else if (Date.now() - quietSince >= HEARTBEAT_EVERY_MS) {
            quietSince = Date.now()
            send(": ping\n\n")
          }
          await sleep(CHECK_EVERY_MS, undefined, { signal: stopped.signal })
        }
      }

      // Not awaited: `start` has to return for the response to begin.
      run()
        .catch((error) => {
          const expected = stopped.signal.aborted || error?.code === "UNAUTHENTICATED"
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
