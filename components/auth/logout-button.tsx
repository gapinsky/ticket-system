"use client"

import { LogOut } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"

export function LogoutButton({
  children = "Wyloguj",
  withIcon = false,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "onClick"> & { withIcon?: boolean }) {
  const router = useRouter()

  async function logout() {
    await authClient.signOut()
    router.replace("/login")
    router.refresh()
  }

  return (
    <Button variant="outline" onClick={logout} {...props}>
      {withIcon && <LogOut />}
      {children}
    </Button>
  )
}
