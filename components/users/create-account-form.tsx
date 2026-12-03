"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { FormProvider, useForm } from "react-hook-form"
import { toast } from "sonner"
import { cn } from "cn"

import { SectionCard } from "@/components/shared/section-card"
import { Button, buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { AccountDataFields, RoleField } from "@/components/users/account-data-fields"
import { NewPasswordFields } from "@/components/users/new-password-fields"
import { sendJson } from "@/lib/api-client"
import { showFieldErrors } from "@/lib/forms"
import { PASSWORD_HINT } from "@/lib/schemas/password"
import { newAccountSchema, type NewAccount, type NewAccountInput } from "@/lib/schemas/user"
import type { AccountFormOptions } from "@/lib/users/types"

export function CreateAccountForm({ options }: { options: AccountFormOptions }) {
  const router = useRouter()
  const form = useForm<NewAccountInput, unknown, NewAccount>({
    resolver: zodResolver(newAccountSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      officeNumber: "",
      positionId: "",
      departmentId: "",
      role: "USER",
      password: "",
      passwordRepeat: "",
    },
  })
  const { isSubmitting } = form.formState
  // The button stays blocked while the list is loading, so the account is not sent twice.
  const [created, setCreated] = useState(false)

  const submit = form.handleSubmit(async (values) => {
    const result = await sendJson<{ id: string }>("POST", "/api/users", values)
    if (!result.ok) {
      showFieldErrors(result.error, form.setError)
      toast.error("Nie udało się utworzyć konta", { description: result.error.message })
      return
    }
    setCreated(true)
    toast.success("Konto utworzone", { description: `${values.firstName} ${values.lastName}` })
    router.push("/admin/konta")
    router.refresh()
  })

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate>
        <SectionCard className="gap-5">
          <AccountDataFields options={options} />
          <Separator />
          <div className="grid gap-4 md:grid-cols-2">
            <RoleField />
          </div>
          <NewPasswordFields className="grid gap-4 md:grid-cols-2" />
          <p className="text-xs text-muted-foreground">
            Hasło musi spełniać wymagania bezpieczeństwa. {PASSWORD_HINT}
          </p>
          <div className="flex flex-col gap-2 md:flex-row-reverse">
            <Button type="submit" className="max-md:h-10" disabled={isSubmitting || created}>
              {isSubmitting ? "Tworzenie…" : "Utwórz konto"}
            </Button>
            <Link href="/admin/konta" className={cn(buttonVariants({ variant: "outline" }), "max-md:h-10")}>
              Anuluj
            </Link>
          </div>
        </SectionCard>
      </form>
    </FormProvider>
  )
}
