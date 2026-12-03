import "server-only"

import type { TicketListFilters } from "@/lib/tickets/filters"
import { countTabs, findCategories, findTickets } from "@/server/modules/tickets/list-query"

// Only the tickets this employee reported.
export async function getEmployeeTicketList(authorId: string, filters: TicketListFilters) {
  const own = { authorId }
  const [counts, categories, items] = await Promise.all([
    countTabs(own),
    findCategories(),
    findTickets(own, filters),
  ])
  return { counts, categories, items }
}
