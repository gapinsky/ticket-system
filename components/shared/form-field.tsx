"use client"

import { useId } from "react"
import { useController, useFormContext } from "react-hook-form"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

// Form fields with a label and an error message. They need a <FormProvider> above them.

export function TextField({
  name,
  label,
  hint,
  keep,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "name" | "id"> & {
  name: string
  label: string
  hint?: string
  // Drops characters the field does not accept, while typing and pasting.
  keep?: (value: string) => string
}) {
  const id = useId()
  const { register, getFieldState, formState } = useFormContext()
  const { error } = getFieldState(name, formState)
  const field = register(name)

  function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target
    if (keep && keep(input.value) !== input.value) {
      // The cursor stays where it was, also after a rejected character in the middle.
      const cursor = keep(input.value.slice(0, input.selectionStart ?? input.value.length)).length
      input.value = keep(input.value)
      input.setSelectionRange(cursor, cursor)
    }
    return field.onChange(event)
  }

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        className="h-10"
        aria-invalid={Boolean(error)}
        {...field}
        onChange={onChange}
        {...props}
      />
      {hint && !error && <FieldDescription>{hint}</FieldDescription>}
      <FieldError errors={[error]} />
    </Field>
  )
}

export function SelectField({
  name,
  label,
  hint,
  options,
  disabled,
}: {
  name: string
  label: string
  hint?: string
  // An empty value means "nothing chosen".
  options: { value: string; label: string }[]
  disabled?: boolean
}) {
  const id = useId()
  const { control } = useFormContext()
  const {
    field: { value, onChange, onBlur, ref },
    fieldState,
  } = useController({ name, control })

  return (
    <Field data-invalid={Boolean(fieldState.error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        items={options}
        value={value ?? ""}
        onValueChange={(next) => onChange(next)}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          ref={ref}
          onBlur={onBlur}
          aria-invalid={Boolean(fieldState.error)}
          className="w-full bg-card data-[size=default]:h-10"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint && !fieldState.error && <FieldDescription>{hint}</FieldDescription>}
      <FieldError errors={[fieldState.error]} />
    </Field>
  )
}
