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

export type TicketHistoryEntry = {
  id: string
  type: "CREATED" | "EDITED" | "STARTED" | "CLOSED" | "DELETED"
  at: Date
  by: string
  changes: { field: "TITLE" | "DESCRIPTION" | "CATEGORY" | "PRIORITY"; from: string | null; to: string }[]
}

export type TicketAuthor = {
  id: string
  name: string
  email: string
  phone: string | null
  officeNumber: string | null
  positionName: string | null
  departmentName: string | null
}

// Everything the ticket page shows.
export type TicketDetails = TicketListItem & {
  categoryId: string
  description: string
  startedAt: Date | null
  author: TicketAuthor
  assignee: { id: string; name: string } | null
  // The author is editing right now, so work cannot start (ch. 15.4).
  locked: boolean
  history: TicketHistoryEntry[]
}
