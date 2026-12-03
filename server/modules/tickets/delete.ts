import "server-only"

import { db } from "@/server/db"
import { lockOwnTicket } from "@/server/modules/tickets/own-ticket"

// F13. The ticket is only marked as deleted: its history stays.
export async function deleteTicket(userId: string, ticketId: string) {
  await db.$transaction(async (tx) => {
    await lockOwnTicket(tx, userId, ticketId)
    await tx.ticketLock.deleteMany({ where: { ticketId } })
    await tx.ticket.update({ where: { id: ticketId }, data: { deletedAt: new Date() } })
    await tx.ticketHistory.create({
      data: { ticketId, performedBy: userId, eventType: "DELETED" },
    })
  })
}
