import { route } from "@/server/http/errors"
import { requireUser } from "@/server/modules/auth/session"
import { markRead } from "@/server/modules/notifications/inbox"

// Mark one as read.
export const PATCH = route(
  async (_request: Request, context: RouteContext<"/api/notifications/[historyId]">) => {
    const user = await requireUser()
    await markRead(user.id, (await context.params).historyId)
    return new Response(null, { status: 204 })
  },
)
