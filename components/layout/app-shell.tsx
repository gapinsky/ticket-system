import { BottomNav } from "@/components/layout/bottom-nav"
import type { NavItem } from "@/components/layout/navigation"
import { Sidebar } from "@/components/layout/sidebar"
import { NotificationsProvider } from "@/components/notifications/notifications-provider"
import type { AppRole } from "@/lib/roles"

// The frame of the whole panel: menu on the left (computer) or at the bottom (phone), page in the middle.
// The page brings its own top bar (see Page), because only the page knows its title.
export function AppShell({
  role,
  items,
  children,
}: {
  role: AppRole
  items: NavItem[]
  children: React.ReactNode
}) {
  return (
    <NotificationsProvider role={role}>
      <div className="flex min-h-screen">
        <Sidebar role={role} items={items} />
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        <BottomNav items={items} />
      </div>
    </NotificationsProvider>
  )
}
