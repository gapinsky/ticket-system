"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { TriangleAlert } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { FormProvider, useForm } from "react-hook-form"
import { toast } from "sonner"
import { cn } from "cn"

import { SelectField, TextareaField, TextField } from "@/components/shared/form-field"
import { SectionCard } from "@/components/shared/section-card"
import { PriorityField } from "@/components/tickets/priority-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { sendJson } from "@/lib/api-client"
import { formatTicketNumber } from "@/lib/format"
import { showFieldErrors } from "@/lib/forms"
import { DESCRIPTION_MAX, newTicketSchema, TITLE_MAX, type NewTicket } from "@/lib/schemas/ticket"

export function NewTicketForm({ categories }: { categories: { id: string; name: string }[] }) {
  const router = useRouter()
  const form = useForm<NewTicket>({
    resolver: zodResolver(newTicketSchema),
    defaultValues: { title: "", categoryId: "", priority: undefined, description: "" },
  })
  const { isSubmitting, errors } = form.formState
  // The button stays blocked while the list is loading, so the ticket is not sent twice.
  const [sent, setSent] = useState(false)
  const invalid = Object.keys(errors).length > 0

  const submit = form.handleSubmit(async (values) => {
    const result = await sendJson<{ id: string; number: number }>("POST", "/api/tickets", values)
    if (!result.ok) {
      showFieldErrors(result.error, form.setError)
      toast.error("Nie udało się wysłać zgłoszenia", { description: result.error.message })
      return
    }
    setSent(true)
    toast.success("Zgłoszenie wysłane", {
      description: `Zgłoszenie ${formatTicketNumber(result.data.number)} trafiło do administratora.`,
    })
    router.push("/moje-zgloszenia")
    router.refresh()
  })

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate>
        <SectionCard className="gap-5">
          {invalid && (
            <Alert variant="destructive">
              <TriangleAlert />
              <div>
                <AlertTitle>Uzupełnij wymagane pola</AlertTitle>
                <AlertDescription>
                  Zgłoszenie nie zostało wysłane. Popraw zaznaczone pola.
                </AlertDescription>
              </div>
            </Alert>
          )}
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
          <p className="text-xs text-muted-foreground">
            Wszystkie pola są wymagane. Po wysłaniu zgłoszenie otrzyma status Wysłane, a administrator
            dostanie powiadomienie.
          </p>
          <div className="flex flex-col gap-2 md:flex-row-reverse">
            <Button type="submit" className="max-md:h-10" disabled={isSubmitting || sent}>
              {isSubmitting ? "Wysyłanie…" : "Wyślij zgłoszenie"}
            </Button>
            <Link
              href="/moje-zgloszenia"
              className={cn(buttonVariants({ variant: "outline" }), "max-md:h-10")}
            >
              Anuluj
            </Link>
          </div>
        </SectionCard>
      </form>
    </FormProvider>
  )
}
