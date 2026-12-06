import "server-only"
import { cache } from "react"
import { headers } from "next/headers"
import { forbidden, redirect, unauthorized } from "next/navigation"
import type { UserRole } from "@/generated/prisma/client"
import { homePath } from "@/lib/routes"
import { auth } from "@/server/auth"
import { db } from "@/server/db"
import { ApiError } from "@/server/http/errors"

// BetterAuth extends the session on activity (30 min idle). This is the hard limit counted from sign-in.
const MAX_SESSION_AGE_MS = 12 * 60 * 60 * 1000

export type CurrentUser = {
  id: string
  email: string
  name: string
  role: UserRole
}

// The signed-in user behind these request headers, or null.
// `refresh: true` counts as activity and moves the idle limit; background requests pass false.
async function readUser(requestHeaders: Headers, refresh: boolean): Promise<CurrentUser | null> {
  const result = await auth.api.getSession({
    headers: requestHeaders,
    query: { disableRefresh: !refresh },
  })
  if (!result) return null

  const { session, user } = result
  if (Date.now() - session.createdAt.getTime() > MAX_SESSION_AGE_MS) {
    await db.session.deleteMany({ where: { id: session.id } })
    return null
  }
  if (!user.isActive) return null

  return { id: user.id, email: user.email, name: user.name, role: user.role as UserRole }
}

// The current user, or null. Read once per request.
export const getCurrentUser = cache(async () => readUser(await headers(), true))

// For requests the browser sends on its own (notifications): they do not extend the session,
// so an abandoned tab still gets signed out after 30 minutes.
export async function requireUserInBackground(requestHeaders: Headers): Promise<CurrentUser> {
  const user = await readUser(requestHeaders, false)
  if (!user) throw new ApiError("UNAUTHENTICATED")
  return user
}

// For Route Handlers: throws ApiError, which `route` turns into 401 or 403.
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (!user) throw new ApiError("UNAUTHENTICATED")
  return user
}

export async function requireRole(role: UserRole): Promise<CurrentUser> {
  const user = await requireUser()
  if (user.role !== role) throw new ApiError("FORBIDDEN")
  return user
}

// For pages: renders the 401 or 403 page (unauthorized() and forbidden() from Next.js).
export async function requirePageUser(): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (!user) unauthorized()
  return user
}

export async function requirePageRole(role: UserRole): Promise<CurrentUser> {
  const user = await requirePageUser()
  if (user.role !== role) forbidden()
  return user
}

// For pages of the employee panel: an administrator is sent to their own panel.
export async function requirePageEmployee(): Promise<CurrentUser> {
  const user = await requirePageUser()
  if (user.role === "ADMIN") redirect(homePath("ADMIN"))
  return user
}
