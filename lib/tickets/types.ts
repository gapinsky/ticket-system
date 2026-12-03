import type { TicketPriority } from "@/lib/tickets/priority"
import type { TicketStatus } from "@/lib/tickets/status"

// One row of a ticket list (table row on a computer, card on a phone).
export type TicketListItem = {
  id: string
  number: number
  title: string
  authorName: string
  categoryName: string
  priority: TicketPriority
  status: TicketStatus
  createdAt: Date
  completedAt: Date | null
}
