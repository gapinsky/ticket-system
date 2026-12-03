import { newPasswordSchema } from "@/lib/schemas/password"
import { readBody } from "@/server/http/body"
import { route } from "@/server/http/errors"
import { requireRole } from "@/server/modules/auth/session"
import { setPassword } from "@/server/modules/users/manage"

export const PUT = route(
  async (request: Request, context: RouteContext<"/api/users/[id]/password">) => {
    await requireRole("ADMIN")
    const { id } = await context.params
    const { password } = await readBody(request, newPasswordSchema)
    await setPassword(id, password)
    return new Response(null, { status: 204 })
  },
)
