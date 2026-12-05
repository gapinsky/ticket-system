"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useId } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { sendJson } from "@/lib/api-client"
import { showFieldErrors } from "@/lib/forms"
import { COMPANY_NAME_MAX, companyEntrySchema, type CompanyEntryInput } from "@/lib/schemas/company"

// One input and its button: adds a new entry or renames an existing one.
export function NameForm({
  url,
  method,
  initial = "",
  label,
  placeholder,
  submitLabel,
  onSaved,
  onCancel,
}: {
  url: string
  method: "POST" | "PATCH"
  initial?: string
  // For screen readers: the input has no visible label.
  label: string
  placeholder?: string
  submitLabel: string
  onSaved: () => void
  onCancel?: () => void
}) {
  const errorId = useId()
  const form = useForm<CompanyEntryInput>({
    resolver: zodResolver(companyEntrySchema),
    defaultValues: { name: initial },
  })
  const { isSubmitting, errors } = form.formState

  const submit = form.handleSubmit(async (values) => {
    const result = await sendJson(method, url, values)
    if (!result.ok) {
      showFieldErrors(result.error, form.setError)
      toast.error("Nie udało się zapisać", { description: result.error.message })
      return
    }
    form.reset({ name: initial && values.name })
    onSaved()
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <Input
          className="h-9 bg-card"
          aria-label={label}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? errorId : undefined}
          placeholder={placeholder}
          maxLength={COMPANY_NAME_MAX}
          autoComplete="off"
          // The rename field opens on request, so it takes the cursor.
          autoFocus={Boolean(onCancel)}
          onKeyDown={(event) => event.key === "Escape" && onCancel?.()}
          {...form.register("name")}
        />
        <Button type="submit" className="h-9" disabled={isSubmitting}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" className="h-9 bg-card" onClick={onCancel}>
            Anuluj
          </Button>
        )}
      </div>
      <FieldError id={errorId} errors={[errors.name]} />
    </form>
  )
}
