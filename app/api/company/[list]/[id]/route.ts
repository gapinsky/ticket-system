import { companyEntrySchema } from "@/lib/schemas/company"
import { readBody } from "@/server/http/body"
import { route } from "@/server/http/errors"
import { requireRole } from "@/server/modules/auth/session"
import { deleteEntry, parseList, renameEntry } from "@/server/modules/organization/lists"

type Context = RouteContext<"/api/company/[list]/[id]">

export const PATCH = route(async (request: Request, context: Context) => {
  await requireRole("ADMIN")
  const { list, id } = await context.params
  const { name } = await readBody(request, companyEntrySchema)
  await renameEntry(parseList(list), id, name)
  return new Response(null, { status: 204 })
})

export const DELETE = route(async (_request: Request, context: Context) => {
  await requireRole("ADMIN")
  const { list, id } = await context.params
  await deleteEntry(parseList(list), id)
  return new Response(null, { status: 204 })
})
