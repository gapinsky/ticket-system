"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { cn } from "cn"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { SectionCard } from "@/components/shared/section-card"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { sendJson } from "@/lib/api-client"
import { formatTicketNumber } from "@/lib/format"
import type { TicketStatusChange } from "@/lib/schemas/ticket"
import { statusLabels, ticketStatuses, type TicketStatus } from "@/lib/tickets/status"

// "Zmiana statusu" on the administrator's ticket page. Only the next step can be chosen.
export function StatusChangeCard({
  ticketId,
  ticketNumber,
  authorName,
  status,
  blocked,
  className,
}: {
  ticketId: string
  ticketNumber: number
  authorName: string
  status: TicketStatus
  // Why this administrator cannot move the ticket on, if they cannot.
  blocked?: string
  className?: string
}) {
  const router = useRouter()
  const [selected, setSelected] = useState<TicketStatus>(status)
  const [saving, setSaving] = useState(false)

  const next: TicketStatusChange | undefined =
    status === "SENT" ? "IN_PROGRESS" : status === "IN_PROGRESS" ? "CLOSED" : undefined
  const chosen = !blocked && selected === next ? next : undefined

  async function save(target: TicketStatusChange) {
    setSaving(true)
    const result = await sendJson("PATCH", `/api/tickets/${ticketId}/status`, { status: target })
    if (result.ok) {
      toast.success("Status zapisany", {
        description: `${authorName} dostanie powiadomienie o zmianie statusu.`,
      })
    } else {
      toast.error("Nie udało się zmienić statusu", { description: result.error.message })
    }
    // Also after a failure: someone else may have changed the ticket.
    router.refresh()
    setSaving(false)
  }

  const saveButton = (
    <Button
      className="max-md:h-10"
      disabled={!chosen || saving}
      onClick={chosen === "IN_PROGRESS" ? () => save(chosen) : undefined}
    >
      Zapisz status
    </Button>
  )

  return (
    <SectionCard title="Zmiana statusu" className={className}>
      <RadioGroup
        aria-label="Status zgłoszenia"
        value={selected}
        onValueChange={(value) => setSelected(value as TicketStatus)}
      >
        {ticketStatuses.map((option) => {
          const enabled = option === status || (option === next && !blocked)
          return (
            <label
              key={option}
              className={cn(
                "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm has-data-checked:border-primary has-data-checked:bg-primary/5",
                enabled ? "cursor-pointer" : "opacity-50"
              )}
            >
              <RadioGroupItem value={option} disabled={!enabled} />
              <span>
                {statusLabels[option]}
                {option === "CLOSED" && (
                  <span className="block text-xs text-muted-foreground">
                    Przenosi zgłoszenie do archiwum
                  </span>
                )}
              </span>
            </label>
          )
        })}
      </RadioGroup>
      {chosen === "CLOSED" ? (
        <ConfirmDialog
          trigger={saveButton}
          title={`Zamknąć zgłoszenie ${formatTicketNumber(ticketNumber)}?`}
          description="Status zmieni się na Zamknięte, a zgłoszenie trafi do archiwum. Autor dostanie powiadomienie."
          confirmLabel="Zamknij zgłoszenie"
          onConfirm={() => save("CLOSED")}
        />
      ) : (
        saveButton
      )}
      <p className="text-xs text-muted-foreground">
        {blocked ?? "Autor zgłoszenia dostanie powiadomienie, a zmiana zostanie zapisana w historii."}
      </p>
    </SectionCard>
  )
}
