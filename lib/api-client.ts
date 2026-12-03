import type { ApiErrorBody } from "@/server/http/errors"

export type ApiFailure = ApiErrorBody["error"]

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiFailure }

const unreachable: ApiFailure = {
  code: "INTERNAL",
  message: "Nie udało się połączyć z serwerem. Spróbuj ponownie.",
}

// Calls our own API from the browser. Never throws: a failure comes back as a value.
export async function sendJson<T = void>(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  url: string,
  body?: unknown,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (response.status === 204) return { ok: true, data: undefined as T }
    const json = await response.json()
    return response.ok ? { ok: true, data: json } : { ok: false, error: json.error }
  } catch {
    return { ok: false, error: unreachable }
  }
}
