import "server-only"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "@/generated/prisma/client"

function createClient() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error("DATABASE_URL is not set")
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
}

// One client per process. In development the module is reloaded on every change,
// so the client is kept on globalThis, otherwise each reload would open a new connection pool.
const globalForDb = globalThis as unknown as { db?: ReturnType<typeof createClient> }

export const db = globalForDb.db ?? createClient()

if (process.env.NODE_ENV !== "production") globalForDb.db = db
