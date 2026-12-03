import "server-only"

import type { Prisma } from "@/generated/prisma/client"
import type { AdminTicketFilters } from "@/lib/tickets/filters"
import { ticketStatus } from "@/lib/tickets/status"
import type { TicketListItem } from "@/lib/tickets/types"
import { db } from "@/server/db"

// The list shows the newest tickets only; paging comes later.
const LIST_LIMIT = 200

export type AdminTicketOverview = {
  stats: { sent: number; inProgress: number; closedThisWeek: number }
  counts: { active: number; archive: number }
  categories: { id: string; name: string }[]
  items: TicketListItem[]
}

// Monday 00:00 of the current week (server time zone).
function startOfWeek(now: Date): Date {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

function listWhere(filters: AdminTicketFilters): Prisma.TicketWhereInput {
  const and: Prisma.TicketWhereInput[] = [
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

export async function getAdminTicketOverview(
  filters: AdminTicketFilters,
): Promise<AdminTicketOverview> {
  const [sent, inProgress, closedThisWeek, archive, categories, tickets] = await Promise.all([
    db.ticket.count({ where: { deletedAt: null, startedAt: null } }),
    db.ticket.count({ where: { deletedAt: null, startedAt: { not: null }, completedAt: null } }),
    db.ticket.count({ where: { completedAt: { gte: startOfWeek(new Date()) } } }),
    db.ticket.count({ where: { completedAt: { not: null } } }),
    db.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.ticket.findMany({
      where: listWhere(filters),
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
    }),
  ])

  return {
    stats: { sent, inProgress, closedThisWeek },
    counts: { active: sent + inProgress, archive },
    categories,
    items: tickets.map((t) => ({
      id: t.id,
      number: t.ticketNumber,
      title: t.title,
      authorName: t.author.name,
      categoryName: t.category.name,
      priority: t.priority,
      status: ticketStatus(t),
      createdAt: t.createdAt,
      completedAt: t.completedAt,
    })),
  }
}
