import type { z } from "zod"

import { ApiError } from "@/server/http/errors"

// The JSON body of a request, checked against a schema. A ZodError becomes 400 with field messages.
export async function readBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.output<Schema>> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    throw new ApiError("VALIDATION")
  }
  return schema.parse(body)
}
