import { AppShell } from "@/components/layout/app-shell"
import { adminNav } from "@/components/layout/navigation"
import { requirePageRole } from "@/server/modules/auth/session"

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  // A layout is not rendered again when moving between pages of the same section,
  // so this check is only the first line of defence. Every admin page checks the role as well.
  await requirePageRole("ADMIN")

  return (
    <AppShell role="ADMIN" items={adminNav}>
      {children}
    </AppShell>
  )
}
