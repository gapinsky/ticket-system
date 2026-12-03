import { ChevronLeft } from "lucide-react"
import Link from "next/link"

// "‹ Wróć do listy" above the content of a subpage, on a computer. On a phone the arrow is in the top bar.
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="hidden items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground md:flex"
    >
      <ChevronLeft className="size-4" />
      {children}
    </Link>
  )
}
