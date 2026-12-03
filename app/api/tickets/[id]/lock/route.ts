import { lockTokenSchema } from "@/lib/schemas/ticket"
import { readBody } from "@/server/http/body"
import { route } from "@/server/http/errors"
import { requireRole } from "@/server/modules/auth/session"
import { acquireLock, releaseLock, renewLock } from "@/server/modules/tickets/edit-lock"

type Context = RouteContext<"/api/tickets/[id]/lock">

export const POST = route(async (_request: Request, context: Context) => {
  const user = await requireRole("USER")
  const { id } = await context.params
  return Response.json({ token: await acquireLock(user.id, id) }, { status: 201 })
})

export const PUT = route(async (request: Request, context: Context) => {
  const user = await requireRole("USER")
  const { id } = await context.params
  const { token } = await readBody(request, lockTokenSchema)
  await renewLock(user.id, id, token)
  return new Response(null, { status: 204 })
})

export const DELETE = route(async (request: Request, context: Context) => {
  const user = await requireRole("USER")
  const { id } = await context.params
  const { token } = await readBody(request, lockTokenSchema)
  await releaseLock(user.id, id, token)
  return new Response(null, { status: 204 })
})
