import { redirect } from "next/navigation"

import { homePath } from "@/lib/routes"
import { getCurrentUser } from "@/server/modules/auth/session"

// The entry point: sends everyone where they belong.
export default async function Home() {
  const user = await getCurrentUser()
  redirect(user ? homePath(user.role) : "/login")
}
