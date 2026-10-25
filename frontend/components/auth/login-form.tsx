"use client"

import { useState, useTransition } from "react"
import { TriangleAlert } from "lucide-react"
import { cn } from "cn"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export type LoginCredentials = { email: string; password: string }

/** Return an error message to show the failure alert; return nothing on success. */
export type LoginHandler = (
  credentials: LoginCredentials
) => Promise<{ error?: string } | void>

export function LoginForm({
  onLogin,
  error: externalError,
  className,
  ...props
}: Omit<React.ComponentProps<"form">, "onSubmit"> & {
  onLogin?: LoginHandler
  /** Controlled error, e.g. from a server action. */
  error?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const [pending, startTransition] = useTransition()
  const showError = failed || externalError

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await onLogin?.({
        email: String(data.get("email") ?? ""),
        password: String(data.get("password") ?? ""),
      })
      setFailed(Boolean(result && result.error))
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn("flex flex-col gap-6", className)}
      {...props}
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Zaloguj się</h1>
        <p className="text-sm text-muted-foreground">
          Podaj służbowy adres e-mail i hasło.
        </p>
      </div>

      {showError && (
        <Alert variant="destructive">
          <TriangleAlert />
          <div>
            <AlertTitle>Nie można się zalogować</AlertTitle>
            <AlertDescription>
              Dane są nieprawidłowe albo konto jest nieaktywne. Skontaktuj się
              z administratorem.
            </AlertDescription>
          </div>
        </Alert>
      )}

      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="imie.nazwisko@firma.pl"
            className="h-10"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">Hasło</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            className="h-10"
            required
          />
        </Field>
        <Button type="submit" size="lg" className="h-10 w-full" disabled={pending}>
          {pending ? "Logowanie…" : "Zaloguj się"}
        </Button>
      </FieldGroup>

      <p className="text-center text-sm text-balance text-muted-foreground">
        Konta zakłada administrator. Jeśli nie masz konta albo nie pamiętasz
        hasła, skontaktuj się z nim.
      </p>
    </form>
  )
}
