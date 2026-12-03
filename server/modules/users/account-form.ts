import "server-only"

import { z } from "zod"

import type { AccountDetails, AccountFormOptions } from "@/lib/users/types"
import { db } from "@/server/db"

export async function getAccountFormOptions(): Promise<AccountFormOptions> {
  const query = { select: { id: true, name: true }, orderBy: { name: "asc" } } as const
  const [departments, positions] = await Promise.all([
    db.department.findMany(query),
    db.position.findMany(query),
  ])
  return { departments, positions }
}

// Null when there is no such account (also when the id is not a UUID at all).
export async function getAccountDetails(id: string): Promise<AccountDetails | null> {
  if (!z.uuid().safeParse(id).success) return null

  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      officeNumber: true,
      departmentId: true,
      positionId: true,
      role: true,
      isActive: true,
      _count: { select: { assignedTickets: { where: { completedAt: null, deletedAt: null } } } },
    },
  })
  if (!user) return null

  const { _count, ...account } = user
  return { ...account, openTickets: _count.assignedTickets }
}
