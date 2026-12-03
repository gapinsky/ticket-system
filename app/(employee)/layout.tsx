import { AppShell } from "@/components/layout/app-shell"
import { employeeNav } from "@/components/layout/navigation"
import { requirePageEmployee } from "@/server/modules/auth/session"

// The employee panel. The folder name in parentheses is not part of the address.
export default async function EmployeeLayout({ children }: { children: React.ReactNode }) {
  // Only the first line of defence: every page checks the user as well (see app/admin/layout.tsx).
  await requirePageEmployee()

  return (
    <AppShell role="USER" items={employeeNav}>
      {children}
    </AppShell>
  )
}
