import { Check } from "lucide-react"
import { cn } from "cn"

import { SectionCard } from "@/components/shared/section-card"
import { formatDateTime } from "@/lib/format"
import { statusLabels, ticketStatuses } from "@/lib/tickets/status"
import type { TicketDetails } from "@/lib/tickets/types"

// "Postęp realizacji": which of the three steps the ticket has reached, and when.
export function TicketProgress({ ticket, className }: { ticket: TicketDetails; className?: string }) {
  const dates = { SENT: ticket.createdAt, IN_PROGRESS: ticket.startedAt, CLOSED: ticket.completedAt }
  const current = ticketStatuses.indexOf(ticket.status)

  return (
    <SectionCard title="Postęp realizacji" className={className}>
      <ol className="flex flex-col gap-3">
        {ticketStatuses.map((status, index) => {
          // Closing is the last step, so a closed ticket has all of them done.
          const done = index < current || ticket.status === "CLOSED"
          const date = dates[status]
          return (
            <li
              key={status}
              aria-current={index === current ? "step" : undefined}
              className="flex items-center gap-3 text-sm"
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs",
                  done && "bg-primary text-primary-foreground",
                  !done && index === current && "border border-primary text-primary",
                  index > current && "bg-muted text-muted-foreground"
                )}
              >
                {done ? <Check className="size-3.5" /> : index + 1}
              </span>
              <div className={cn(index > current && "text-muted-foreground")}>
                <p className="font-medium">{statusLabels[status]}</p>
                <p className="text-xs text-muted-foreground">{date ? formatDateTime(date) : "—"}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </SectionCard>
  )
}
