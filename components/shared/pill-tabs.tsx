import Link from "next/link"
import { cn } from "cn"

export type PillTab = {
  label: string
  count?: number
  href: string
  active: boolean
}

// Tabs as links, so the chosen one is in the URL and works without any script.
export function PillTabs({ tabs }: { tabs: PillTab[] }) {
  return (
    <nav className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
            tab.active
              ? "border-primary bg-primary font-medium text-primary-foreground"
              : "bg-card text-muted-foreground hover:text-foreground"
          )}
        >
          {tab.label}
          {tab.count !== undefined && ` (${tab.count})`}
        </Link>
      ))}
    </nav>
  )
}
