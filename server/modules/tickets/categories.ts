import "server-only"

import { db } from "@/server/db"

// Categories a ticket can be reported in. An edited ticket may keep its category after it was withdrawn.
export function getActiveCategories(keep?: string) {
  return db.category.findMany({
    where: keep ? { OR: [{ isActive: true }, { id: keep }] } : { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  })
}
