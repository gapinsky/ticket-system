import "server-only"

import { z } from "zod"

import { Prisma } from "@/generated/prisma/client"
import { companyLists, type CompanyEntry, type CompanyList } from "@/lib/organization/lists"
import { db } from "@/server/db"
import { ApiError } from "@/server/http/errors"

// F-"Firma": departments and positions. Both tables have the same shape.
// Names are unique regardless of letter case (an index in the database).

// Prisma gives each model its own type; this is the part they share.
type Table = {
  findMany(args: object): Promise<{ id: string; name: string; _count: { users: number } }[]>
  create(args: object): Promise<{ id: string }>
  updateMany(args: object): Promise<{ count: number }>
  deleteMany(args: object): Promise<{ count: number }>
}

function table(list: CompanyList): Table {
  return (list === "departments" ? db.department : db.position) as unknown as Table
}

export function parseList(value: string): CompanyList {
  const list = companyLists.find((name) => name === value)
  if (!list) throw new ApiError("NOT_FOUND")
  return list
}

const missing = () => new ApiError("NOT_FOUND", "Tej pozycji już nie ma. Odśwież stronę.")

function assertId(id: string) {
  if (!z.uuid().safeParse(id).success) throw missing()
}

function explain(error: unknown, name: string): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    throw new ApiError("CONFLICT", `Nazwa „${name}” jest już na liście.`, {
      name: "Taka nazwa już istnieje.",
    })
  }
  throw error
}

export async function getCompanyList(list: CompanyList): Promise<CompanyEntry[]> {
  const rows = await table(list).findMany({
    select: { id: true, name: true, _count: { select: { users: true } } },
    orderBy: { name: "asc" },
  })
  return rows.map(({ _count, ...row }) => ({ ...row, people: _count.users }))
}

export function addEntry(list: CompanyList, name: string) {
  return table(list)
    .create({ data: { name }, select: { id: true } })
    .catch((error) => explain(error, name))
}

// Accounts point to the entry, so a new name shows on all of them at once.
export async function renameEntry(list: CompanyList, id: string, name: string) {
  assertId(id)
  const { count } = await table(list)
    .updateMany({ where: { id }, data: { name } })
    .catch((error) => explain(error, name))
  if (count === 0) throw missing()
}

// The database empties this field on the accounts that used the entry.
export async function deleteEntry(list: CompanyList, id: string) {
  assertId(id)
  const { count } = await table(list).deleteMany({ where: { id } })
  if (count === 0) throw missing()
}
