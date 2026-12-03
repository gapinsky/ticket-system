import { Building2, ClipboardList, Users, type LucideIcon } from "lucide-react"

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  // Other paths that belong to this item, e.g. a detail page keeps its list highlighted.
  activeFor?: string[]
}

// The menu of each role. The employee menu will be added here next to this one.
export const adminNav: NavItem[] = [
  {
    href: "/admin/zgloszenia",
    label: "Zgłoszenia",
    icon: ClipboardList,
    activeFor: ["/admin/zgloszenie"],
  },
  { href: "/admin/konta", label: "Konta", icon: Users },
  { href: "/admin/firma", label: "Firma", icon: Building2 },
]
