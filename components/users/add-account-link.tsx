import { CirclePlus } from "lucide-react"
import Link from "next/link"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"

// "Dodaj konto": in the top bar on a computer, under the list on a phone.
export function AddAccountLink({ className }: { className?: string }) {
  return (
    <Link href="/admin/konta/nowe" className={cn(buttonVariants(), className)}>
      <CirclePlus />
      Dodaj konto
    </Link>
  )
}
