import "server-only"

import type { NewTicket } from "@/lib/schemas/ticket"
import { db } from "@/server/db"
import { ApiError } from "@/server/http/errors"

// The ticket, its first history entry and the notifications are saved together or not at all.
export async function createTicket(authorId: string, input: NewTicket) {
  return db.$transaction(async (tx) => {
    const category = await tx.category.findFirst({
      where: { id: input.categoryId, isActive: true },
      select: { name: true },
    })
    if (!category) {
      throw new ApiError("VALIDATION", "Wybrana kategoria nie jest dostępna.", {
        categoryId: "Wybierz kategorię z listy.",
      })
    }

    const ticket = await tx.ticket.create({
      data: { ...input, authorId },
      select: { id: true, ticketNumber: true },
    })
    const admins = await tx.user.findMany({
      where: { role: "ADMIN", isActive: true },
      select: { id: true },
    })
    await tx.ticketHistory.create({
      data: {
        ticketId: ticket.id,
        performedBy: authorId,
        eventType: "CREATED",
        // The initial values; there is nothing before them.
        changes: {
          create: [
            { field: "TITLE", newValue: input.title },
            { field: "DESCRIPTION", newValue: input.description },
            { field: "CATEGORY", newValue: category.name },
            { field: "PRIORITY", newValue: input.priority },
          ],
        },
        notifications: { create: admins.map((admin) => ({ recipientId: admin.id })) },
      },
    })
    return { id: ticket.id, number: ticket.ticketNumber }
  })
}
