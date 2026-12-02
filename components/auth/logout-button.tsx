"use client"

import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"

export function LogoutButton() {
  const router = useRouter()

  async function logout() {
    await authClient.signOut()
    router.replace("/login")
    router.refresh()
  }

  return (
    <Button variant="outline" onClick={logout}>
      Wyloguj
    </Button>
  )
}
