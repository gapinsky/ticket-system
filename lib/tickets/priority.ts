export const ticketPriorities = ["LOW", "NORMAL", "HIGH", "CRITICAL"] as const

export type TicketPriority = (typeof ticketPriorities)[number]

export const priorityLabels: Record<TicketPriority, string> = {
  LOW: "Niski",
  NORMAL: "Normalny",
  HIGH: "Wysoki",
  CRITICAL: "Krytyczny",
}
