"use client"

import { TextField } from "@/components/shared/form-field"

export function NewPasswordFields({
  label = "Hasło",
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <div className={className}>
      <TextField name="password" label={label} type="password" autoComplete="new-password" />
      <TextField name="passwordRepeat" label="Powtórz hasło" type="password" autoComplete="new-password" />
    </div>
  )
}
