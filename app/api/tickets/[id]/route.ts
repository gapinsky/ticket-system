import { editTicketSchema } from "@/lib/schemas/ticket"
import { readBody } from "@/server/http/body"
import { route } from "@/server/http/errors"
import { requireRole } from "@/server/modules/auth/session"
import { deleteTicket } from "@/server/modules/tickets/delete"
import { editTicket } from "@/server/modules/tickets/edit"

export const PATCH = route(async (request: Request, context: RouteContext<"/api/tickets/[id]">) => {
  const user = await requireRole("USER")
  const { id } = await context.params
  await editTicket(user.id, id, await readBody(request, editTicketSchema))
  return new Response(null, { status: 204 })
})

export const DELETE = route(async (_request: Request, context: RouteContext<"/api/tickets/[id]">) => {
  const user = await requireRole("USER")
  const { id } = await context.params
  await deleteTicket(user.id, id)
  return new Response(null, { status: 204 })
})
