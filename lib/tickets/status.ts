export const ticketStatuses = ["SENT", "IN_PROGRESS", "CLOSED"] as const

export type TicketStatus = (typeof ticketStatuses)[number]

export const statusLabels: Record<TicketStatus, string> = {
  SENT: "Wysłane",
  IN_PROGRESS: "W trakcie",
  CLOSED: "Zamknięte",
}

// The status is not stored in the database, it follows from the dates:
// no startedAt means sent, startedAt without completedAt means in progress, completedAt means closed.
export function ticketStatus(ticket: {
  startedAt: Date | null
  completedAt: Date | null
}): TicketStatus {
  if (ticket.completedAt) return "CLOSED"
  if (ticket.startedAt) return "IN_PROGRESS"
  return "SENT"
}
