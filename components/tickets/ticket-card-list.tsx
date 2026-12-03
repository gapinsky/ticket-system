import Link from "next/link"

import { TicketPriorityBadge } from "@/components/tickets/priority-badge"
import { TicketStatusBadge } from "@/components/tickets/status-badge"
import { formatDate, formatTicketNumber } from "@/lib/format"
import type { TicketListItem } from "@/lib/tickets/types"

// The ticket list on a phone: a card per ticket. TicketTable shows the same data on a computer.
export function TicketCardList({
  items,
  basePath,
  showAuthor,
}: {
  items: TicketListItem[]
  basePath: string
  // Without the author the card shows the creation date.
  showAuthor: boolean
}) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((ticket) => (
        <li key={ticket.id}>
          <Link
            href={`${basePath}/${ticket.id}`}
            className="flex flex-col gap-2 rounded-xl border bg-card p-3.5 active:bg-accent"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                {formatTicketNumber(ticket.number)} ·{" "}
                {showAuthor ? ticket.authorName : formatDate(ticket.createdAt)}
              </span>
              <TicketStatusBadge status={ticket.status} />
            </div>
            <p className="font-medium wrap-anywhere">{ticket.title}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <TicketPriorityBadge priority={ticket.priority} />
              {ticket.categoryName}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
