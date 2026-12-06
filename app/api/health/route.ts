import { db } from "@/server/db"

export const dynamic = "force-dynamic"

// For the container healthcheck: the server answers and the database is reachable. No sign-in, no details.
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`
    return Response.json({ status: "ok" })
  } catch (error) {
    console.error(error)
    return Response.json({ status: "error" }, { status: 503 })
  }
}
