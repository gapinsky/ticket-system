import type { NavItem } from "@/components/layout/navigation"
import { NavLink } from "@/components/layout/nav-link"

// The tab bar on a phone. On a computer the sidebar takes its place.
export function BottomNav({ items }: { items: NavItem[] }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card md:hidden">
      {items.map(({ href, label, icon: Icon, activeFor = [] }) => (
        <NavLink
          key={href}
          href={href}
          label={label}
          icon={<Icon />}
          activePaths={[href, ...activeFor]}
          variant="tab"
        />
      ))}
    </nav>
  )
}
