"use client"

import { Pencil, Trash2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { cn } from "cn"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { SectionCard } from "@/components/shared/section-card"
import { Button, buttonVariants } from "@/components/ui/button"
import { sendJson } from "@/lib/api-client"
import { formatTicketNumber } from "@/lib/format"

const dangerButton = "border-destructive/40 bg-card text-destructive hover:bg-destructive/10 hover:text-destructive"

// "Akcje" of the author, shown while the ticket has the status Wysłane (F12, F13).
export function TicketActionsCard({
  ticketId,
  ticketNumber,
  className,
}: {
  ticketId: string
  ticketNumber: number
  className?: string
}) {
  const router = useRouter()
  const number = formatTicketNumber(ticketNumber)

  async function remove() {
    const result = await sendJson("DELETE", `/api/tickets/${ticketId}`)
    if (!result.ok) {
      toast.error("Nie udało się usunąć zgłoszenia", { description: result.error.message })
      router.refresh()
      return
    }
    toast.success("Zgłoszenie usunięte", { description: `Zgłoszenie ${number} zniknęło z listy.` })
    router.push("/moje-zgloszenia")
    router.refresh()
  }

  return (
    <SectionCard title="Akcje" className={className}>
      <div className="flex flex-col gap-2">
        <Link
          href={`/zgloszenie/${ticketId}/edycja`}
          className={cn(buttonVariants({ variant: "outline" }), "bg-card max-md:h-10")}
        >
          <Pencil />
          Edytuj zgłoszenie
        </Link>
        <ConfirmDialog
          trigger={
            <Button variant="outline" className={`max-md:h-10 ${dangerButton}`}>
              <Trash2 />
              Usuń zgłoszenie
            </Button>
          }
          title={`Usunąć zgłoszenie ${number}?`}
          description="Zgłoszenie zostanie usunięte z systemu. Tej operacji nie można cofnąć."
          confirmLabel="Usuń zgłoszenie"
          confirmVariant="outline"
          confirmClassName={dangerButton}
          onConfirm={remove}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Edycja i usunięcie są możliwe tylko dla zgłoszenia ze statusem Wysłane.
      </p>
    </SectionCard>
  )
}
