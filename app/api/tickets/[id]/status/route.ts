import { ticketStatusChangeSchema } from "@/lib/schemas/ticket"
import { readBody } from "@/server/http/body"
import { route } from "@/server/http/errors"
import { requireRole } from "@/server/modules/auth/session"
import { changeTicketStatus } from "@/server/modules/tickets/change-status"

export const PATCH = route(
  async (request: Request, context: RouteContext<"/api/tickets/[id]/status">) => {
    const admin = await requireRole("ADMIN")
    const { id } = await context.params
    const { status } = await readBody(request, ticketStatusChangeSchema)
    await changeTicketStatus(admin.id, id, status)
    return new Response(null, { status: 204 })
  },
)
