import { accountStatusSchema } from "@/lib/schemas/user"
import { readBody } from "@/server/http/body"
import { route } from "@/server/http/errors"
import { requireRole } from "@/server/modules/auth/session"
import { setAccountActive } from "@/server/modules/users/manage"

export const PUT = route(
  async (request: Request, context: RouteContext<"/api/users/[id]/status">) => {
    const admin = await requireRole("ADMIN")
    const { id } = await context.params
    const { isActive } = await readBody(request, accountStatusSchema)
    await setAccountActive(admin.id, id, isActive)
    return new Response(null, { status: 204 })
  },
)
