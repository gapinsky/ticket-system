import { LogoutButton } from "@/components/auth/logout-button"
import { Logo } from "@/components/brand/logo"
import type { NavItem } from "@/components/layout/navigation"
import { NavLink } from "@/components/layout/nav-link"
import { roleLabels, type AppRole } from "@/lib/roles"

// The left menu on a computer. On a phone the bottom bar takes its place.
export function Sidebar({ role, items }: { role: AppRole; items: NavItem[] }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r bg-card md:flex">
      <div className="px-5 pt-5">
        <Logo />
      </div>
      <p className="px-5 pt-6 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
        {roleLabels[role]}
      </p>
      <nav className="flex flex-col gap-1 px-3">
        {items.map(({ href, label, icon: Icon, activeFor = [] }) => (
          <NavLink
            key={href}
            href={href}
            label={label}
            icon={<Icon />}
            activePaths={[href, ...activeFor]}
            variant="sidebar"
          />
        ))}
      </nav>
      <div className="mt-auto p-3">
        <LogoutButton
          variant="ghost"
          withIcon
          className="w-full justify-start text-muted-foreground"
        />
      </div>
    </aside>
  )
}
