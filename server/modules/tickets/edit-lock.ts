import "server-only"

import { db } from "@/server/db"
import { ApiError } from "@/server/http/errors"
import { lockOwnTicket } from "@/server/modules/tickets/own-ticket"

// THE EDIT LOCK (ch. 15.4). At most one per ticket (primary key), 5 minutes from the last renewal.
// All times come from the database.

// Only the author can hold the lock, so an existing one is their own (another window, a closed tab):
// the new window takes it over and the old token stops working.
export async function acquireLock(userId: string, ticketId: string): Promise<string> {
  return db.$transaction(async (tx) => {
    await lockOwnTicket(tx, userId, ticketId)
    const [lock] = await tx.$queryRaw<{ lock_token: string }[]>`
      INSERT INTO ticket_locks (ticket_id, locked_by) VALUES (${ticketId}::uuid, ${userId}::uuid)
      ON CONFLICT (ticket_id) DO UPDATE SET
        locked_by = excluded.locked_by, lock_token = excluded.lock_token,
        locked_at = now(), expires_at = now() + interval '5 minutes'
      RETURNING lock_token`
    return lock.lock_token
  })
}

// Also revives an expired lock, as long as nobody took it over and work has not started.
export async function renewLock(userId: string, ticketId: string, token: string) {
  await db.$transaction(async (tx) => {
    await lockOwnTicket(tx, userId, ticketId)
    const renewed = await tx.$executeRaw`
      UPDATE ticket_locks SET expires_at = now() + interval '5 minutes'
      WHERE ticket_id = ${ticketId}::uuid AND locked_by = ${userId}::uuid AND lock_token = ${token}::uuid`
    if (renewed === 0) {
      throw new ApiError("CONFLICT", "Edycję przejęto w innym oknie.")
    }
  })
}

export async function releaseLock(userId: string, ticketId: string, token: string) {
  await db.ticketLock.deleteMany({ where: { ticketId, lockedBy: userId, lockToken: token } })
}
