"use client"

import { TextField, SelectField } from "@/components/shared/form-field"
import { roleLabels, type AppRole } from "@/lib/roles"
import { keepDigits, keepPhoneChars } from "@/lib/schemas/user"
import type { AccountFormOptions, Option } from "@/lib/users/types"

const choices = (items: Option[]) => [
  { value: "", label: "Nie wybrano" },
  ...items.map((item) => ({ value: item.id, label: item.name })),
]

// Personal and workplace data, the same for a new and an edited account.
export function AccountDataFields({ options }: { options: AccountFormOptions }) {
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        <TextField name="firstName" label="Imię" autoComplete="off" />
        <TextField name="lastName" label="Nazwisko" autoComplete="off" />
        <TextField name="email" label="E-mail" type="email" autoComplete="off" hint="Służy też jako login." />
        <TextField
          name="phone"
          label="Numer telefonu"
          type="tel"
          autoComplete="off"
          maxLength={20}
          keep={keepPhoneChars}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <SelectField name="positionId" label="Stanowisko pracy" options={choices(options.positions)} />
        <SelectField name="departmentId" label="Dział" options={choices(options.departments)} />
        <TextField
          name="officeNumber"
          label="Numer biura"
          inputMode="numeric"
          autoComplete="off"
          maxLength={20}
          keep={keepDigits}
        />
      </div>
    </>
  )
}

export function RoleField({ disabled, hint }: { disabled?: boolean; hint?: string }) {
  return (
    <SelectField
      name="role"
      label="Rola w systemie"
      disabled={disabled}
      hint={hint ?? "Pracownik albo Administrator"}
      options={(["USER", "ADMIN"] satisfies AppRole[]).map((role) => ({
        value: role,
        label: roleLabels[role],
      }))}
    />
  )
}
