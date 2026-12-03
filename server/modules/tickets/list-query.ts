import "server-only"

import type { Prisma } from "@/generated/prisma/client"
import type { TicketListFilters } from "@/lib/tickets/filters"
import { ticketStatus } from "@/lib/tickets/status"
import type { TicketListItem } from "@/lib/tickets/types"
import { db } from "@/server/db"

// What the administrator's and the employee's ticket lists have in common.
// `scope` says whose tickets are visible; the filters can only narrow it.

// The list shows the newest tickets only; paging comes later.
const LIST_LIMIT = 200

function listWhere(
  scope: Prisma.TicketWhereInput,
  filters: TicketListFilters,
): Prisma.TicketWhereInput {
  const and: Prisma.TicketWhereInput[] = [
    scope,
    { deletedAt: null },
    filters.widok === "archiwum" ? { completedAt: { not: null } } : { completedAt: null },
  ]

  // The status follows from the dates (see lib/tickets/status.ts).
  if (filters.status === "SENT") and.push({ startedAt: null })
  if (filters.status === "IN_PROGRESS") and.push({ startedAt: { not: null }, completedAt: null })
  if (filters.status === "CLOSED") and.push({ completedAt: { not: null } })

  if (filters.kategoria) and.push({ categoryId: filters.kategoria })
  if (filters.priorytet) and.push({ priority: filters.priorytet })

  if (filters.q) {
    const number = /^#?(\d{1,9})$/.exec(filters.q)?.[1]
    and.push({
      OR: [
        { title: { contains: filters.q, mode: "insensitive" } },
        { description: { contains: filters.q, mode: "insensitive" } },
        ...(number ? [{ ticketNumber: Number(number) }] : []),
      ],
    })
  }
  return { AND: and }
}

export async function findTickets(
  scope: Prisma.TicketWhereInput,
  filters: TicketListFilters,
): Promise<TicketListItem[]> {
  const tickets = await db.ticket.findMany({
    where: listWhere(scope, filters),
    orderBy: filters.widok === "archiwum" ? { completedAt: "desc" } : { createdAt: "desc" },
    take: LIST_LIMIT,
    select: {
      id: true,
      ticketNumber: true,
      title: true,
      priority: true,
      createdAt: true,
      startedAt: true,
      completedAt: true,
      author: { select: { name: true } },
      category: { select: { name: true } },
    },
  })

  return tickets.map((t) => ({
    id: t.id,
    number: t.ticketNumber,
    title: t.title,
    authorName: t.author.name,
    categoryName: t.category.name,
    priority: t.priority,
    status: ticketStatus(t),
    createdAt: t.createdAt,
    completedAt: t.completedAt,
  }))
}

export async function countTabs(scope: Prisma.TicketWhereInput) {
  const [active, archive] = await Promise.all([
    db.ticket.count({ where: { AND: [scope, { deletedAt: null, completedAt: null }] } }),
    db.ticket.count({ where: { AND: [scope, { deletedAt: null, completedAt: { not: null } }] } }),
  ])
  return { active, archive }
}

export function findCategories() {
  return db.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } })
}
