import { route } from "@/server/http/errors"
import { requireUserInBackground } from "@/server/modules/auth/session"
import { notificationStream } from "@/server/modules/notifications/stream"

export const GET = route(async (request: Request) => {
  // Answers 401 before the stream starts; the browser then does not reconnect on its own.
  await requireUserInBackground(request.headers)

  return new Response(notificationStream(request), {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      // no-transform keeps compression from holding the events back.
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  })
})
