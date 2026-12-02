import { redirect } from "next/navigation"

import { AuthWrapper } from "@/components/auth/auth-wrapper"
import { LoginPanel } from "@/components/auth/login-panel"
import { homePath } from "@/lib/routes"
import { getCurrentUser } from "@/server/modules/auth/session"

export default async function LoginPage() {
  // A signed-in user has nothing to do here.
  const user = await getCurrentUser()
  if (user) redirect(homePath(user.role))

  return (
    <AuthWrapper>
      <LoginPanel />
    </AuthWrapper>
  )
}
