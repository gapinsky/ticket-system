import "server-only"

import type { TicketListFilters } from "@/lib/tickets/filters"
import { db } from "@/server/db"
import { countTabs, findCategories, findTickets } from "@/server/modules/tickets/list-query"

// Monday 00:00 of the current week (server time zone).
function startOfWeek(now: Date): Date {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

// Every ticket, with the numbers for the statistic cards.
export async function getAdminTicketOverview(filters: TicketListFilters) {
  const [sent, inProgress, closedThisWeek, counts, categories, items] = await Promise.all([
    db.ticket.count({ where: { deletedAt: null, startedAt: null } }),
    db.ticket.count({ where: { deletedAt: null, startedAt: { not: null }, completedAt: null } }),
    db.ticket.count({ where: { completedAt: { gte: startOfWeek(new Date()) } } }),
    countTabs({}),
    findCategories(),
    findTickets({}, filters),
  ])

  return { stats: { sent, inProgress, closedThisWeek }, counts, categories, items }
}
