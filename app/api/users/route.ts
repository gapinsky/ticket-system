import { newAccountSchema } from "@/lib/schemas/user"
import { readBody } from "@/server/http/body"
import { route } from "@/server/http/errors"
import { requireRole } from "@/server/modules/auth/session"
import { createAccount } from "@/server/modules/users/manage"

export const POST = route(async (request: Request) => {
  await requireRole("ADMIN")
  const id = await createAccount(await readBody(request, newAccountSchema))
  return Response.json({ id }, { status: 201 })
})
