import type { FieldValues, Path, UseFormSetError } from "react-hook-form"

import type { ApiFailure } from "@/lib/api-client"

// Puts the server's field messages under the matching form fields.
export function showFieldErrors<T extends FieldValues>(
  error: ApiFailure,
  setError: UseFormSetError<T>,
) {
  for (const [name, message] of Object.entries(error.fields ?? {})) {
    setError(name as Path<T>, { message }, { shouldFocus: true })
  }
}
