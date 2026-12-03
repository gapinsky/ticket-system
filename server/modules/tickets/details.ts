import "server-only"

import { z } from "zod"

import { ticketStatus } from "@/lib/tickets/status"
import type { TicketDetails } from "@/lib/tickets/types"
import { db } from "@/server/db"

// Null when there is no such ticket (also deleted, or an id that is not a UUID).
// It does not check who asks: the page does.
export async function getTicketDetails(id: string): Promise<TicketDetails | null> {
  if (!z.uuid().safeParse(id).success) return null

  const ticket = await db.ticket.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      ticketNumber: true,
      title: true,
      description: true,
      priority: true,
      createdAt: true,
      startedAt: true,
      completedAt: true,
      category: { select: { id: true, name: true } },
      author: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          officeNumber: true,
          position: { select: { name: true } },
          department: { select: { name: true } },
        },
      },
      assignee: { select: { id: true, name: true } },
      lock: { select: { expiresAt: true } },
      history: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
          id: true,
          eventType: true,
          createdAt: true,
          performer: { select: { name: true } },
          changes: {
            orderBy: { field: "asc" },
            select: { field: true, oldValue: true, newValue: true },
          },
        },
      },
    },
  })
  if (!ticket) return null

  const { position, department, ...author } = ticket.author
  return {
    id: ticket.id,
    number: ticket.ticketNumber,
    title: ticket.title,
    description: ticket.description,
    priority: ticket.priority,
    status: ticketStatus(ticket),
    createdAt: ticket.createdAt,
    startedAt: ticket.startedAt,
    completedAt: ticket.completedAt,
    categoryId: ticket.category.id,
    categoryName: ticket.category.name,
    authorName: author.name,
    author: {
      ...author,
      positionName: position?.name ?? null,
      departmentName: department?.name ?? null,
    },
    assignee: ticket.assignee,
    locked: ticket.lock !== null && ticket.lock.expiresAt > new Date(),
    history: ticket.history.map((entry) => ({
      id: entry.id,
      type: entry.eventType,
      at: entry.createdAt,
      by: entry.performer.name,
      changes: entry.changes.map((c) => ({ field: c.field, from: c.oldValue, to: c.newValue })),
    })),
  }
}
