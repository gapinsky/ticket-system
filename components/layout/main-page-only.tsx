"use client"

import { usePathname } from "next/navigation"

// Shows its content only on the listed paths.
export function MainPageOnly({ paths, children }: { paths: string[]; children: React.ReactNode }) {
  return paths.includes(usePathname()) ? children : null
}
