import "server-only"

import { z } from "zod"

import type { Prisma } from "@/generated/prisma/client"
import { ApiError } from "@/server/http/errors"

// F12, F13: only the author changes or deletes a ticket, and only before work on it starts.
// Locks the ticket row until the end of the transaction, so a start cannot happen meanwhile.
export async function lockOwnTicket(tx: Prisma.TransactionClient, userId: string, id: string) {
  if (!z.uuid().safeParse(id).success) {
    throw new ApiError("NOT_FOUND", "Nie ma takiego zgłoszenia.")
  }
  const [ticket] = await tx.$queryRaw<
    { author_id: string; started_at: Date | null; deleted_at: Date | null }[]
  >`SELECT author_id, started_at, deleted_at FROM tickets WHERE id = ${id}::uuid FOR NO KEY UPDATE`

  if (!ticket || ticket.deleted_at) throw new ApiError("NOT_FOUND", "Nie ma takiego zgłoszenia.")
  if (ticket.author_id !== userId) throw new ApiError("FORBIDDEN")
  if (ticket.started_at) {
    throw new ApiError(
      "CONFLICT",
      "Zgłoszenie można edytować i usunąć tylko przed rozpoczęciem realizacji.",
    )
  }
}
