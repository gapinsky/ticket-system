"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { TriangleAlert } from "lucide-react"
import { useForm } from "react-hook-form"
import { cn } from "cn"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { loginSchema, type LoginInput } from "@/lib/schemas/auth"

export type LoginCredentials = LoginInput

export const LOGIN_ERROR_MESSAGE =
  "Dane są nieprawidłowe albo konto jest nieaktywne. Skontaktuj się z administratorem."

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
  error?: boolean
}) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })
  const message = errorMessage ?? (externalError ? LOGIN_ERROR_MESSAGE : null)

  // Runs only when the data passes the schema; `credentials` is the cleaned-up value.
  const submit = handleSubmit(async (credentials) => {
    const result = await onLogin?.(credentials)
    setErrorMessage(result && result.error ? result.error : null)
  })

  return (
    <form
      onSubmit={submit}
      noValidate
      className={cn("flex flex-col gap-6", className)}
      {...props}
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Zaloguj się</h1>
        <p className="text-sm text-muted-foreground">
          Podaj służbowy adres e-mail i hasło.
        </p>
      </div>

      {message && (
        <Alert variant="destructive">
          <TriangleAlert />
          <div>
            <AlertTitle>Nie można się zalogować</AlertTitle>
            <AlertDescription>{message}</AlertDescription>
          </div>
        </Alert>
      )}

      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="imie.nazwisko@firma.pl"
            className="h-10"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">Hasło</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            className="h-10"
            placeholder="•••••••••••••"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>
        <Button
          type="submit"
          size="lg"
          className="h-10 w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Logowanie…" : "Zaloguj się"}
        </Button>
      </FieldGroup>

      <p className="text-center text-sm text-balance text-muted-foreground">
        Konta zakłada administrator. Jeśli nie masz konta albo nie pamiętasz
        hasła, skontaktuj się z nim.
      </p>
    </form>
  )
}
