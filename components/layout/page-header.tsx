import { ChevronLeft } from "lucide-react"
import Link from "next/link"

import { LogoutButton } from "@/components/auth/logout-button"
import { UserChip } from "@/components/layout/user-chip"
import { NotificationBell } from "@/components/notifications/notification-bell"
import { requirePageUser } from "@/server/modules/auth/session"

// The top bar: page title on the left, page actions and the signed-in user on the right.
// On a phone the user chip is replaced by a "Wyloguj" link, because the sidebar is not there.
export async function PageHeader({
  title,
  shortTitle,
  backHref,
  actions,
}: {
  title: string
  // A shorter title for a phone, where the full one does not fit.
  shortTitle?: string
  // A subpage: on a phone an arrow before the title leads back.
  backHref?: string
  actions?: React.ReactNode
}) {
  const user = await requirePageUser()

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-card px-4 md:px-6">
      {backHref && (
        <Link href={backHref} aria-label="Wróć" className="-ml-1 text-primary md:hidden">
          <ChevronLeft className="size-5" />
        </Link>
      )}
      <h1 className="truncate text-base font-semibold md:text-lg">
        {shortTitle ? (
          <>
            <span className="md:hidden">{shortTitle}</span>
            <span className="hidden md:inline">{title}</span>
          </>
        ) : (
          title
        )}
      </h1>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        {actions}
        <NotificationBell />
        <div className="hidden md:block">
          <UserChip name={user.name} />
        </div>
        <LogoutButton variant="ghost" size="sm" className="text-muted-foreground md:hidden" />
      </div>
    </header>
  )
}
