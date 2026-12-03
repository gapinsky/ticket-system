"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"

// One link, two looks: a row in the sidebar (computer) and a tab in the bottom bar (phone).
const variants = {
  sidebar: {
    base: "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors [&_svg]:size-4",
    active: "bg-primary/10 font-medium text-primary",
    idle: "text-muted-foreground hover:bg-accent hover:text-foreground",
  },
  tab: {
    base: "flex flex-1 flex-col items-center gap-1 py-2.5 text-xs transition-colors [&_svg]:size-5",
    active: "font-medium text-primary",
    idle: "text-muted-foreground",
  },
}

export function NavLink({
  href,
  label,
  icon,
  activePaths,
  variant,
}: {
  href: string
  label: string
  icon: React.ReactNode
  activePaths: string[]
  variant: keyof typeof variants
}) {
  const pathname = usePathname()
  const active = activePaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  const style = variants[variant]

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(style.base, active ? style.active : style.idle)}
    >
      {icon}
      {label}
    </Link>
  )
}
