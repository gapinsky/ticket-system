import { MainPageOnly } from "@/components/layout/main-page-only"
import type { NavItem } from "@/components/layout/navigation"
import { NavLink } from "@/components/layout/nav-link"

// The tab bar on a phone, only on the main page of each section; subpages have a back arrow instead.
// On a computer the sidebar takes its place.
export function BottomNav({ items }: { items: NavItem[] }) {
  return (
    <MainPageOnly paths={items.filter((item) => !item.subpage).map((item) => item.href)}>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card md:hidden">
        {items.map(({ href, label, shortLabel, icon: Icon, activeFor = [] }) => (
          <NavLink
            key={href}
            href={href}
            label={shortLabel ?? label}
            icon={<Icon />}
            activePaths={[href, ...activeFor]}
            variant="tab"
          />
        ))}
      </nav>
    </MainPageOnly>
  )
}
