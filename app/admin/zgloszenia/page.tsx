import { LogoutButton } from "@/components/auth/logout-button"
import { requirePageRole } from "@/server/modules/auth/session"

// Placeholder until the ticket list for administrators is built.
export default async function AdminTicketsPage() {
  const user = await requirePageRole("ADMIN")

  return (
    <main className="flex min-h-screen flex-col items-start gap-4 p-8">
      <h1 className="text-2xl font-bold">Zgłoszenia (administrator)</h1>
      <p className="text-muted-foreground">
        Zalogowano jako {user.name} ({user.email}).
      </p>
      <LogoutButton />
    </main>
  )
}
