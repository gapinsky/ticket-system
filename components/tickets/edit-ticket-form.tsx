"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Info, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { FormProvider, useForm } from "react-hook-form"
import { toast } from "sonner"
import { cn } from "cn"

import { SectionCard } from "@/components/shared/section-card"
import { TicketFields } from "@/components/tickets/ticket-fields"
import { useEditLock } from "@/components/tickets/use-edit-lock"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { sendJson } from "@/lib/api-client"
import { showFieldErrors } from "@/lib/forms"
import { newTicketSchema, type NewTicket } from "@/lib/schemas/ticket"

export function EditTicketForm({
  ticketId,
  values,
  categories,
}: {
  ticketId: string
  values: NewTicket
  categories: { id: string; name: string }[]
}) {
  const router = useRouter()
  const lock = useEditLock(ticketId)
  const form = useForm<NewTicket>({ resolver: zodResolver(newTicketSchema), defaultValues: values })
  const { isSubmitting } = form.formState
  const [saved, setSaved] = useState(false)
  const ticketPath = `/zgloszenie/${ticketId}`

  const submit = form.handleSubmit(async (data) => {
    const lockToken = await lock.confirm()
    if (!lockToken) {
      toast.error("Nie udało się zapisać zmian", { description: "Brak blokady edycji." })
      return
    }
    const result = await sendJson("PATCH", `/api/tickets/${ticketId}`, { ...data, lockToken })
    if (!result.ok) {
      showFieldErrors(result.error, form.setError)
      toast.error("Nie udało się zapisać zmian", { description: result.error.message })
      return
    }
    setSaved(true)
    toast.success("Zmiany zapisane")
    router.push(ticketPath)
    router.refresh()
  })

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate>
        <SectionCard className="gap-5">
          {lock.state === "lost" && !saved ? (
            <Alert variant="destructive">
              <TriangleAlert />
              <div>
                <AlertTitle>Nie można edytować zgłoszenia</AlertTitle>
                <AlertDescription>{lock.message}</AlertDescription>
              </div>
            </Alert>
          ) : (
            <Alert className="bg-primary/10 text-primary">
              <Info />
              <div>
                <AlertTitle>Edycja jest możliwa, dopóki zgłoszenie ma status Wysłane</AlertTitle>
                <AlertDescription>Zmiany zostaną zapisane w historii zgłoszenia.</AlertDescription>
              </div>
            </Alert>
          )}
          <TicketFields categories={categories} />
          <div className="flex flex-col gap-2 md:flex-row-reverse">
            <Button
              type="submit"
              className="max-md:h-10"
              disabled={lock.state !== "held" || isSubmitting || saved}
            >
              {isSubmitting ? "Zapisywanie…" : "Zapisz zmiany"}
            </Button>
            <Link href={ticketPath} className={cn(buttonVariants({ variant: "outline" }), "max-md:h-10")}>
              Anuluj
            </Link>
          </div>
        </SectionCard>
      </form>
    </FormProvider>
  )
}
