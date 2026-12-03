"use client"

import { SelectField, TextareaField, TextField } from "@/components/shared/form-field"
import { PriorityField } from "@/components/tickets/priority-field"
import { DESCRIPTION_MAX, TITLE_MAX } from "@/lib/schemas/ticket"

// The fields of a ticket, the same for a new and an edited one.
export function TicketFields({ categories }: { categories: { id: string; name: string }[] }) {
  return (
    <>
      <TextField name="title" label="Tytuł" placeholder="Krótki opis problemu" maxLength={TITLE_MAX} />
      <SelectField
        name="categoryId"
        label="Kategoria"
        placeholder="Wybierz kategorię"
        options={categories.map((category) => ({ value: category.id, label: category.name }))}
      />
      <PriorityField name="priority" />
      <TextareaField
        name="description"
        label="Opis problemu"
        placeholder="Opisz, co się dzieje, od kiedy i czego dotyczy problem…"
        maxLength={DESCRIPTION_MAX}
      />
    </>
  )
}
