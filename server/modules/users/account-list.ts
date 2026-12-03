import "server-only"

import type { AccountListItem } from "@/lib/users/types"
import { db } from "@/server/db"

// All accounts, active ones first, then by surname. A company this size needs no paging.
export async function getAccountList(): Promise<AccountListItem[]> {
  const users = await db.user.findMany({
    orderBy: [{ isActive: "desc" }, { lastName: "asc" }, { firstName: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      position: { select: { name: true } },
      department: { select: { name: true } },
    },
  })

  return users.map(({ position, department, ...user }) => ({
    ...user,
    positionName: position?.name ?? null,
    departmentName: department?.name ?? null,
  }))
}
