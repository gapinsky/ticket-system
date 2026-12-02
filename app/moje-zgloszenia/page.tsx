import { redirect } from "next/navigation"

import { LogoutButton } from "@/components/auth/logout-button"
import { homePath } from "@/lib/routes"
import { requirePageUser } from "@/server/modules/auth/session"

// Placeholder until the ticket list for employees is built.
export default async function MyTicketsPage() {
  const user = await requirePageUser()
  if (user.role === "ADMIN") redirect(homePath("ADMIN"))

  return (
    <main className="flex min-h-screen flex-col items-start gap-4 p-8">
      <h1 className="text-2xl font-bold">Moje zgłoszenia</h1>
      <p className="text-muted-foreground">
        Zalogowano jako {user.name} ({user.email}).
      </p>
      <LogoutButton />
    </main>
  )
}
