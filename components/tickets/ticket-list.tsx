import { SearchX } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { TicketCardList } from "@/components/tickets/ticket-card-list"
import { TicketTable } from "@/components/tickets/ticket-table"
import type { TicketListItem } from "@/lib/tickets/types"

// A ticket list that fits the screen: a table on a computer, cards on a phone, a message when it is empty.
export function TicketList({
  items,
  basePath,
  dateColumn,
  empty,
  showAuthor = true,
}: {
  items: TicketListItem[]
  // The ticket page is `${basePath}/${id}`.
  basePath: string
  dateColumn: "created" | "closed"
  empty: { title: string; description?: string }
  // An employee sees only their own tickets, so the author would repeat in every row.
  showAuthor?: boolean
}) {
  if (items.length === 0) return <EmptyState icon={SearchX} {...empty} />

  return (
    <>
      <div className="hidden md:block">
        <TicketTable
          items={items}
          basePath={basePath}
          dateColumn={dateColumn}
          showAuthor={showAuthor}
        />
      </div>
      <div className="md:hidden">
        <TicketCardList items={items} basePath={basePath} showAuthor={showAuthor} />
      </div>
    </>
  )
}
