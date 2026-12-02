"use client"

import { useRouter } from "next/navigation"

import {
  LOGIN_ERROR_MESSAGE,
  LoginForm,
  type LoginHandler,
} from "@/components/auth/login-form"
import { authClient } from "@/lib/auth-client"

// Connects the login form to BetterAuth.
export function LoginPanel() {
  const router = useRouter()

  const onLogin: LoginHandler = async (credentials) => {
    try {
      const { error } = await authClient.signIn.email(credentials)
      if (error) {
        // BetterAuth limits sign-in attempts; that case deserves its own message.
        if (error.status === 429) {
          return { error: "Zbyt wiele prób logowania. Spróbuj ponownie za chwilę." }
        }
        return { error: LOGIN_ERROR_MESSAGE }
      }
    } catch {
      return { error: LOGIN_ERROR_MESSAGE }
    }
    // The server decides where this user lands (see app/page.tsx).
    router.replace("/")
    router.refresh()
  }

  return <LoginForm onLogin={onLogin} />
}
