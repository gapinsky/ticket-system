import { companyEntrySchema } from "@/lib/schemas/company"
import { readBody } from "@/server/http/body"
import { route } from "@/server/http/errors"
import { requireRole } from "@/server/modules/auth/session"
import { addEntry, parseList } from "@/server/modules/organization/lists"

export const POST = route(async (request: Request, context: RouteContext<"/api/company/[list]">) => {
  await requireRole("ADMIN")
  const list = parseList((await context.params).list)
  const { name } = await readBody(request, companyEntrySchema)
  return Response.json(await addEntry(list, name), { status: 201 })
})
