import { Building2, CirclePlus, ClipboardList, Users, type LucideIcon } from "lucide-react"

export type NavItem = {
  href: string
  label: string
  // For the bottom bar on a phone, if the label is too long there.
  shortLabel?: string
  icon: LucideIcon
  // Opened from another page: on a phone it has a back arrow instead of the bottom bar.
  subpage?: boolean
  // Other paths that belong to this item, e.g. a detail page keeps its list highlighted.
  activeFor?: string[]
}

// The menu of each role.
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

export const employeeNav: NavItem[] = [
  {
    href: "/moje-zgloszenia",
    label: "Moje zgłoszenia",
    shortLabel: "Zgłoszenia",
    icon: ClipboardList,
    activeFor: ["/zgloszenie"],
  },
  {
    href: "/nowe-zgloszenie",
    label: "Nowe zgłoszenie",
    shortLabel: "Nowe",
    icon: CirclePlus,
    subpage: true,
  },
]
