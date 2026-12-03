import Link from "next/link"

import { TicketPriorityBadge } from "@/components/tickets/priority-badge"
import { TicketStatusBadge } from "@/components/tickets/status-badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate, formatTicketNumber } from "@/lib/format"
import type { TicketListItem } from "@/lib/tickets/types"

// The ticket list on a computer. TicketCardList shows the same data on a phone.
export function TicketTable({
  items,
  basePath,
  dateColumn,
  showAuthor,
}: {
  items: TicketListItem[]
  basePath: string
  dateColumn: "created" | "closed"
  showAuthor: boolean
}) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="text-xs text-muted-foreground">
            <TableHead className="pl-4">ID</TableHead>
            <TableHead>Tytuł</TableHead>
            {showAuthor && <TableHead>Autor</TableHead>}
            <TableHead>Kategoria</TableHead>
            <TableHead>Priorytet</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="pr-4">{dateColumn === "closed" ? "Zamknięto" : "Utworzono"}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((ticket) => (
            <TableRow key={ticket.id}>
              <TableCell className="pl-4 text-muted-foreground">
                {formatTicketNumber(ticket.number)}
              </TableCell>
              <TableCell className="max-w-72 truncate font-medium">
                <Link href={`${basePath}/${ticket.id}`} className="hover:text-primary hover:underline">
                  {ticket.title}
                </Link>
              </TableCell>
              {showAuthor && <TableCell>{ticket.authorName}</TableCell>}
              <TableCell>{ticket.categoryName}</TableCell>
              <TableCell>
                <TicketPriorityBadge priority={ticket.priority} />
              </TableCell>
              <TableCell>
                <TicketStatusBadge status={ticket.status} />
              </TableCell>
              <TableCell className="pr-4 text-muted-foreground">
                {formatDate(dateColumn === "closed" ? (ticket.completedAt ?? ticket.createdAt) : ticket.createdAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
