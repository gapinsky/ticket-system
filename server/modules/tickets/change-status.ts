import "server-only"

import { z } from "zod"

import type { TicketStatusChange } from "@/lib/schemas/ticket"
import { db } from "@/server/db"
import { ApiError } from "@/server/http/errors"

const LOCKED = "Autor właśnie edytuje zgłoszenie. Spróbuj ponownie za chwilę."

// F11. The status follows from the dates, so changing it means setting a date.
// The change, its history entry and the notification for the author are saved together.
export async function changeTicketStatus(
  adminId: string,
  ticketId: string,
  status: TicketStatusChange,
) {
  if (!z.uuid().safeParse(ticketId).success) {
    throw new ApiError("NOT_FOUND", "Nie ma takiego zgłoszenia.")
  }

  try {
    await db.$transaction(async (tx) => {
      // FOR SHARE: the account cannot be deactivated or lose its role until we finish
      // (see lockAccount in server/modules/users/manage.ts).
      const [admin] = await tx.$queryRaw<{ role: string; is_active: boolean }[]>`
        SELECT role::text AS role, is_active FROM users WHERE id = ${adminId}::uuid FOR SHARE`
      if (!admin || admin.role !== "ADMIN" || !admin.is_active) throw new ApiError("FORBIDDEN")

      const ticket = await tx.ticket.findFirst({
        where: { id: ticketId, deletedAt: null },
        select: {
          authorId: true,
          assigneeId: true,
          startedAt: true,
          completedAt: true,
          lock: { select: { expiresAt: true } },
        },
      })
      if (!ticket) throw new ApiError("NOT_FOUND", "Nie ma takiego zgłoszenia.")
      if (ticket.completedAt) throw new ApiError("CONFLICT", "Zgłoszenie jest już zamknięte.")

      const now = new Date()
      // The expected state is part of every update: of two simultaneous changes only one succeeds.
      let changed: { count: number }
      if (status === "IN_PROGRESS") {
        if (ticket.startedAt) {
          throw new ApiError("CONFLICT", "Realizacja zgłoszenia została już rozpoczęta.")
        }
        if (ticket.lock && ticket.lock.expiresAt > now) throw new ApiError("CONFLICT", LOCKED)
        changed = await tx.ticket.updateMany({
          where: { id: ticketId, startedAt: null, deletedAt: null },
          data: { assigneeId: adminId, startedAt: now },
        })
      } else {
        if (!ticket.startedAt) {
          throw new ApiError("CONFLICT", "Najpierw trzeba rozpocząć realizację zgłoszenia.")
        }
        if (ticket.assigneeId !== adminId) {
          throw new ApiError(
            "FORBIDDEN",
            "Zgłoszenie może zamknąć tylko administrator, który rozpoczął realizację.",
          )
        }
        changed = await tx.ticket.updateMany({
          where: { id: ticketId, assigneeId: adminId, completedAt: null },
          data: { completedAt: now },
        })
      }
      if (changed.count === 0) {
        throw new ApiError("CONFLICT", "Status zmienił się w międzyczasie.")
      }

      await tx.ticketHistory.create({
        data: {
          ticketId,
          performedBy: adminId,
          eventType: status === "IN_PROGRESS" ? "STARTED" : "CLOSED",
          notifications: { create: { recipientId: ticket.authorId } },
        },
      })
    })
  } catch (error) {
    // The author took the edit lock after our check; the database trigger stopped the start.
    if (error instanceof Error && error.message.includes("właśnie edytowane")) {
      throw new ApiError("CONFLICT", LOCKED)
    }
    throw error
  }
}
