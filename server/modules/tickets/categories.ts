import "server-only"

import { db } from "@/server/db"

// Categories a new ticket can be reported in.
export function getActiveCategories() {
  return db.category.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  })
}
