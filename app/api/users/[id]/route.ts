import { accountDataSchema } from "@/lib/schemas/user"
import { readBody } from "@/server/http/body"
import { route } from "@/server/http/errors"
import { requireRole } from "@/server/modules/auth/session"
import { updateAccount } from "@/server/modules/users/manage"

export const PATCH = route(async (request: Request, context: RouteContext<"/api/users/[id]">) => {
  const admin = await requireRole("ADMIN")
  const { id } = await context.params
  await updateAccount(admin.id, id, await readBody(request, accountDataSchema))
  return new Response(null, { status: 204 })
})
