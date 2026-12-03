import "server-only"

import type { TicketField } from "@/generated/prisma/client"
import type { EditTicket } from "@/lib/schemas/ticket"
import { db } from "@/server/db"
import { ApiError } from "@/server/http/errors"
import { lockOwnTicket } from "@/server/modules/tickets/own-ticket"

// F12. Saves the changes with their history and releases the lock.
export async function editTicket(userId: string, ticketId: string, input: EditTicket) {
  const { lockToken, ...data } = input

  await db.$transaction(async (tx) => {
    await lockOwnTicket(tx, userId, ticketId)

    const held = await tx.$queryRaw<unknown[]>`
      SELECT 1 FROM ticket_locks
      WHERE ticket_id = ${ticketId}::uuid AND locked_by = ${userId}::uuid
        AND lock_token = ${lockToken}::uuid AND expires_at > now()`
    if (held.length === 0) {
      throw new ApiError("CONFLICT", "Blokada edycji wygasła albo przejęto ją w innym oknie.")
    }

    const before = await tx.ticket.findUniqueOrThrow({
      where: { id: ticketId },
      select: {
        title: true,
        description: true,
        priority: true,
        categoryId: true,
        category: { select: { name: true } },
      },
    })
    const changes: { field: TicketField; oldValue: string; newValue: string }[] = []
    const compare = (field: TicketField, oldValue: string, newValue: string) => {
      if (oldValue !== newValue) changes.push({ field, oldValue, newValue })
    }
    compare("TITLE", before.title, data.title)
    compare("DESCRIPTION", before.description, data.description)
    compare("PRIORITY", before.priority, data.priority)

    if (data.categoryId !== before.categoryId) {
      const category = await tx.category.findFirst({
        where: { id: data.categoryId, isActive: true },
        select: { name: true },
      })
      if (!category) {
        throw new ApiError("VALIDATION", "Wybrana kategoria nie jest dostępna.", {
          categoryId: "Wybierz kategorię z listy.",
        })
      }
      // The history keeps the names from the time of the change.
      changes.push({ field: "CATEGORY", oldValue: before.category.name, newValue: category.name })
    }

    // Saving without a change leaves no trace in the history.
    if (changes.length > 0) {
      await tx.ticket.update({ where: { id: ticketId }, data })
      await tx.ticketHistory.create({
        data: {
          ticketId,
          performedBy: userId,
          eventType: "EDITED",
          changes: { create: changes },
        },
      })
    }
    await tx.ticketLock.delete({ where: { ticketId } })
  })
}
