"use client"

import { useId } from "react"
import { useController, useFormContext } from "react-hook-form"

import { Field, FieldError } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { priorityLabels, ticketPriorities } from "@/lib/tickets/priority"

// The priority as four tiles. Needs a <FormProvider> above it.
export function PriorityField({ name }: { name: string }) {
  const id = useId()
  const { control } = useFormContext()
  const {
    field: { value, onChange, ref },
    fieldState: { error },
  } = useController({ name, control })

  return (
    <Field data-invalid={Boolean(error)}>
      <span id={id} className="text-sm font-medium">
        Priorytet
      </span>
      <RadioGroup
        aria-labelledby={id}
        aria-invalid={Boolean(error)}
        value={value ?? ""}
        onValueChange={(next) => onChange(next)}
        className="grid-cols-2 md:grid-cols-4"
      >
        {ticketPriorities.map((priority, index) => (
          <label
            key={priority}
            className="flex cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 py-2.5 text-sm text-foreground has-data-checked:border-primary has-data-checked:bg-primary/5"
          >
            <RadioGroupItem value={priority} inputRef={index === 0 ? ref : undefined} />
            {priorityLabels[priority]}
          </label>
        ))}
      </RadioGroup>
      <FieldError errors={[error]} />
    </Field>
  )
}
