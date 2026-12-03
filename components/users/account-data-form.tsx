"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { FormProvider, useForm } from "react-hook-form"
import { toast } from "sonner"
import { cn } from "cn"

import { SectionCard } from "@/components/shared/section-card"
import { Button, buttonVariants } from "@/components/ui/button"
import { AccountDataFields, RoleField } from "@/components/users/account-data-fields"
import { sendJson } from "@/lib/api-client"
import { showFieldErrors } from "@/lib/forms"
import { accountDataSchema, type AccountData, type AccountDataInput } from "@/lib/schemas/user"
import type { AccountDetails, AccountFormOptions } from "@/lib/users/types"

const formValues = (account: AccountDetails | AccountData): AccountDataInput => ({
  firstName: account.firstName,
  lastName: account.lastName,
  email: account.email,
  phone: account.phone ?? "",
  officeNumber: account.officeNumber ?? "",
  positionId: account.positionId ?? "",
  departmentId: account.departmentId ?? "",
  role: account.role,
})

// "Dane konta" on the edit page.
export function AccountDataForm({
  account,
  options,
  roleLock,
}: {
  account: AccountDetails
  options: AccountFormOptions
  // Why the role cannot be changed, if it cannot.
  roleLock?: string
}) {
  const router = useRouter()
  const form = useForm<AccountDataInput, unknown, AccountData>({
    resolver: zodResolver(accountDataSchema),
    defaultValues: formValues(account),
  })
  const { isSubmitting } = form.formState

  const submit = form.handleSubmit(async (values) => {
    const result = await sendJson("PATCH", `/api/users/${account.id}`, values)
    if (!result.ok) {
      showFieldErrors(result.error, form.setError)
      toast.error("Nie udało się zapisać zmian", { description: result.error.message })
      return
    }
    // The cleaned-up values become the new starting point of the form.
    form.reset(formValues(values))
    toast.success("Zmiany zapisane")
    router.refresh()
  })

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate>
        <SectionCard title="Dane konta">
          <AccountDataFields options={options} />
          <div className="grid gap-4 md:grid-cols-2">
            <RoleField
              disabled={Boolean(roleLock)}
              hint={roleLock ?? "Zmiana roli kończy aktywne sesje użytkownika."}
            />
          </div>
          <div className="flex flex-col gap-2 md:flex-row-reverse">
            <Button type="submit" className="max-md:h-10" disabled={isSubmitting}>
              {isSubmitting ? "Zapisywanie…" : "Zapisz zmiany"}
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
