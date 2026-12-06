import { route } from "@/server/http/errors"
import { requireUser, requireUserInBackground } from "@/server/modules/auth/session"
import { getNotifications, markRead } from "@/server/modules/notifications/inbox"

// The list is reloaded by the browser itself, so reading it is not activity.
export const GET = route(async (request: Request) => {
  const user = await requireUserInBackground(request.headers)
  return Response.json(await getNotifications(user))
})

// Mark all as read.
export const PATCH = route(async () => {
  const user = await requireUser()
  await markRead(user.id)
  return new Response(null, { status: 204 })
})
