import { newTicketSchema } from "@/lib/schemas/ticket"
import { readBody } from "@/server/http/body"
import { route } from "@/server/http/errors"
import { requireRole } from "@/server/modules/auth/session"
import { createTicket } from "@/server/modules/tickets/create"

// Tickets are reported by employees; the author always comes from the session.
export const POST = route(async (request: Request) => {
  const user = await requireRole("USER")
  const ticket = await createTicket(user.id, await readBody(request, newTicketSchema))
  return Response.json(ticket, { status: 201 })
})
