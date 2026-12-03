"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { KeyRound } from "lucide-react"
import { useRouter } from "next/navigation"
import { FormProvider, useForm } from "react-hook-form"
import { toast } from "sonner"

import { SectionCard } from "@/components/shared/section-card"
import { Button } from "@/components/ui/button"
import { NewPasswordFields } from "@/components/users/new-password-fields"
import { sendJson } from "@/lib/api-client"
import { showFieldErrors } from "@/lib/forms"
import { newPasswordSchema, PASSWORD_HINT, type NewPasswordInput } from "@/lib/schemas/password"

export function PasswordResetCard({ userId, isSelf }: { userId: string; isSelf: boolean }) {
  const router = useRouter()
  const form = useForm<NewPasswordInput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", passwordRepeat: "" },
  })
  const { isSubmitting } = form.formState

  const submit = form.handleSubmit(async (values) => {
    const result = await sendJson("PUT", `/api/users/${userId}/password`, values)
    if (!result.ok) {
      showFieldErrors(result.error, form.setError)
      toast.error("Nie udało się ustawić hasła", { description: result.error.message })
      return
    }
    form.reset()
    toast.success("Nowe hasło ustawione")
    // The own session has just ended.
    if (isSelf) {
      router.replace("/login")
      router.refresh()
    }
  })

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate>
        <SectionCard
          title={
            <>
              <KeyRound className="size-4" />
              Resetowanie hasła
            </>
          }
        >
          <NewPasswordFields label="Nowe hasło" className="flex flex-col gap-4" />
          <Button type="submit" variant="outline" className="max-md:h-10" disabled={isSubmitting}>
            Ustaw nowe hasło
          </Button>
          <p className="text-xs text-muted-foreground">
            {PASSWORD_HINT} Dotychczasowe hasło przestanie obowiązywać, a{" "}
            {isSelf ? "Ty zostaniesz wylogowany." : "aktywne sesje użytkownika zostaną zakończone."}
          </p>
        </SectionCard>
      </form>
    </FormProvider>
  )
}
