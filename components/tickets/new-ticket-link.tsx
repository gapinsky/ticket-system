import { CirclePlus } from "lucide-react"
import Link from "next/link"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"

// "Nowe zgłoszenie": in the top bar on a computer, under the list on a phone.
export function NewTicketLink({ className }: { className?: string }) {
  return (
    <Link href="/nowe-zgloszenie" className={cn(buttonVariants(), className)}>
      <CirclePlus />
      Nowe zgłoszenie
    </Link>
  )
}
