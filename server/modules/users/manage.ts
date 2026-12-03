import "server-only"

import { z } from "zod"

import { Prisma } from "@/generated/prisma/client"
import { accountDataSchema, type AccountData, type NewAccount } from "@/lib/schemas/user"
import { db } from "@/server/db"
import { ApiError } from "@/server/http/errors"
import { hashPassword } from "@/server/modules/auth/password"

type Tx = Prisma.TransactionClient

function assertAccountId(id: string): void {
  if (!z.uuid().safeParse(id).success) throw new ApiError("NOT_FOUND", "Nie ma takiego konta.")
}

function userData({ firstName, lastName, ...data }: AccountData) {
  return { ...data, firstName, lastName, name: `${firstName} ${lastName}` }
}

// Turns database errors the administrator can fix into messages.
function explain(error: unknown, email: string): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      throw new ApiError("CONFLICT", `Adres „${email}” jest już używany przez inne konto.`, {
        email: "Ten adres e-mail jest już zajęty.",
      })
    }
    if (error.code === "P2003") {
      throw new ApiError(
        "CONFLICT",
        "Wybrane stanowisko lub dział już nie istnieje. Odśwież stronę i wybierz ponownie.",
      )
    }
  }
  throw error
}

// ROW LOCKS BEFORE CHANGING SOMEONE'S ACCESS
// Locks the account and all active administrators, always in id order (no deadlocks).
// Starting a ticket has to lock the administrator's row FOR SHARE, so it cannot slip in
// between the check for open tickets and the change.
async function lockAccount(tx: Tx, actorId: string, id: string) {
  const rows = await tx.$queryRaw<{ id: string; role: string; is_active: boolean }[]>`
    SELECT id, role::text AS role, is_active FROM users
    WHERE id = ${id}::uuid OR (role = 'ADMIN' AND is_active)
    ORDER BY id
    FOR UPDATE`

  // Another administrator may have taken this one's access while we were waiting.
  if (!rows.some((r) => r.id === actorId && r.role === "ADMIN" && r.is_active)) {
    throw new ApiError("FORBIDDEN")
  }
  const target = rows.find((r) => r.id === id)
  if (!target) throw new ApiError("NOT_FOUND", "Nie ma takiego konta.")
  return target
}

async function assertNoOpenTickets(tx: Tx, userId: string, action: string) {
  const open = await tx.ticket.count({
    where: { assigneeId: userId, completedAt: null, deletedAt: null },
  })
  if (open > 0) {
    throw new ApiError(
      "CONFLICT",
      `Nie można ${action}: administrator ma niezamknięte zgłoszenia (${open}).`,
    )
  }
}

export async function createAccount(input: NewAccount): Promise<string> {
  // Parsing keeps the account fields only, without the passwords.
  const data = accountDataSchema.parse(input)
  const passwordHash = await hashPassword(input.password)

  try {
    return await db.$transaction(async (tx) => {
      const user = await tx.user.create({ data: userData(data), select: { id: true } })
      await tx.account.create({
        data: { userId: user.id, accountId: user.id, password: passwordHash },
      })
      return user.id
    })
  } catch (error) {
    explain(error, data.email)
  }
}

export async function updateAccount(actorId: string, id: string, data: AccountData) {
  assertAccountId(id)
  try {
    await db.$transaction(async (tx) => {
      const target = await lockAccount(tx, actorId, id)
      const roleChanged = target.role !== data.role

      if (roleChanged) {
        if (id === actorId) {
          throw new ApiError("CONFLICT", "Nie możesz zmienić własnej roli.")
        }
        await assertNoOpenTickets(tx, id, "zmienić roli")
      }
      await tx.user.update({ where: { id }, data: userData(data) })
      if (roleChanged) await tx.session.deleteMany({ where: { userId: id } })
    })
  } catch (error) {
    explain(error, data.email)
  }
}

export async function setAccountActive(actorId: string, id: string, isActive: boolean) {
  assertAccountId(id)
  await db.$transaction(async (tx) => {
    await lockAccount(tx, actorId, id)

    if (!isActive) {
      if (id === actorId) {
        throw new ApiError("CONFLICT", "Nie możesz dezaktywować własnego konta.")
      }
      await assertNoOpenTickets(tx, id, "dezaktywować konta")
    }
    await tx.user.update({ where: { id }, data: { isActive } })
    if (!isActive) await tx.session.deleteMany({ where: { userId: id } })
  })
}

// Ends every session of the user, also the administrator's own one.
export async function setPassword(id: string, password: string) {
  assertAccountId(id)
  const passwordHash = await hashPassword(password)

  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id }, select: { id: true } })
    if (!user) throw new ApiError("NOT_FOUND", "Nie ma takiego konta.")

    await tx.account.upsert({
      where: { userId: id },
      update: { password: passwordHash },
      create: { userId: id, accountId: id, password: passwordHash },
    })
    await tx.session.deleteMany({ where: { userId: id } })
  })
}
