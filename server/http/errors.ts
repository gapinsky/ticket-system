import { ZodError } from "zod"

import { isAllowedOrigin } from "@/server/http/origin"

// Error codes sent to the client: 400, 401, 403, 404, 409, 500.
export type ErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL"

const statuses = {
  VALIDATION: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL: 500,
} as const satisfies Record<ErrorCode, number>

const defaultMessages = {
  VALIDATION: "Dane są nieprawidłowe.",
  UNAUTHENTICATED: "Zaloguj się, aby kontynuować.",
  FORBIDDEN: "Brak dostępu.",
  NOT_FOUND: "Nie znaleziono.",
  CONFLICT: "Operacja koliduje z aktualnym stanem.",
  INTERNAL: "Wystąpił błąd serwera.",
} as const satisfies Record<ErrorCode, string>

// The same shape for every error, so the client handles all of them one way.
export type ApiErrorBody = {
  error: {
    code: ErrorCode
    message: string
    fields?: Record<string, string>
  }
}

// Throw it anywhere in a Route Handler; `route` turns it into a response.
export class ApiError extends Error {
  readonly code: ErrorCode
  readonly status: number
  readonly fields?: Record<string, string>

  constructor(code: ErrorCode, message?: string, fields?: Record<string, string>) {
    super(message ?? defaultMessages[code])
    this.name = "ApiError"
    this.code = code
    this.status = statuses[code]
    this.fields = fields
  }
}

// First message for each field, keyed by the field path ("email", "address.street").
export function fieldErrors(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join(".")
    if (!(key in fields)) fields[key] = issue.message
  }
  return fields
}

function json(code: ErrorCode, message: string, fields?: Record<string, string>) {
  const body: ApiErrorBody = { error: { code, message, ...(fields && { fields }) } }
  return Response.json(body, { status: statuses[code] })
}

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) return json(error.code, error.message, error.fields)
  if (error instanceof ZodError) {
    return json("VALIDATION", defaultMessages.VALIDATION, fieldErrors(error))
  }
  // Anything else is a bug or an infrastructure failure: log it, tell the client nothing about it.
  console.error(error)
  return json("INTERNAL", defaultMessages.INTERNAL)
}

// Wraps a Route Handler: every thrown error becomes the same JSON response.
// The arguments are passed through, so `request` and `context` (with `params`) keep their types.
export function route<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      const [request] = args
      if (request instanceof Request && !isAllowedOrigin(request)) throw new ApiError("FORBIDDEN")
      return await handler(...args)
    } catch (error) {
      return errorResponse(error)
    }
  }
}
