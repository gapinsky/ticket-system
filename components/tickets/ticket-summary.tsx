import { SectionCard } from "@/components/shared/section-card"
import { TicketPriorityBadge } from "@/components/tickets/priority-badge"
import { TicketStatusBadge } from "@/components/tickets/status-badge"
import { formatDateTime, formatTicketNumber } from "@/lib/format"
import { priorityLabels } from "@/lib/tickets/priority"
import type { TicketDetails } from "@/lib/tickets/types"

// The content of a ticket: title, description and the basic data.
export function TicketSummary({ ticket, className }: { ticket: TicketDetails; className?: string }) {
  const facts = [
    ["Kategoria", ticket.categoryName],
    ["Priorytet", priorityLabels[ticket.priority]],
    ["Autor", ticket.author.name],
    ["Data utworzenia", formatDateTime(ticket.createdAt)],
  ]

  return (
    <SectionCard className={className}>
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold wrap-anywhere">{ticket.title}</h2>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <TicketStatusBadge status={ticket.status} />
          <TicketPriorityBadge priority={ticket.priority} />
          {formatTicketNumber(ticket.number)} · utworzono {formatDateTime(ticket.createdAt)}
        </div>
      </div>
      <p className="text-sm whitespace-pre-wrap wrap-anywhere">{ticket.description}</p>
      <dl className="grid grid-cols-2 gap-3 text-sm md:flex md:flex-wrap md:gap-x-10">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  )
}
