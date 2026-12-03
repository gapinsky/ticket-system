import { notFound } from "next/navigation"

import { Page } from "@/components/layout/page"
import { BackLink } from "@/components/shared/back-link"
import { AccountDataForm } from "@/components/users/account-data-form"
import { AccountStatusCard } from "@/components/users/account-status-card"
import { PasswordResetCard } from "@/components/users/password-reset-card"
import { requirePageRole } from "@/server/modules/auth/session"
import { getAccountDetails, getAccountFormOptions } from "@/server/modules/users/account-form"

export default async function EditAccountPage({ params }: PageProps<"/admin/konta/[id]">) {
  const admin = await requirePageRole("ADMIN")

  const { id } = await params
  const [account, options] = await Promise.all([getAccountDetails(id), getAccountFormOptions()])
  if (!account) notFound()

  const name = `${account.firstName} ${account.lastName}`
  const isSelf = account.id === admin.id
  // The server refuses these changes anyway; here the administrator learns why beforehand.
  const openTickets =
    account.openTickets > 0
      ? `Administrator ma niezamknięte zgłoszenia (${account.openTickets}).`
      : undefined

  return (
    <Page title={`Konto: ${name}`} backHref="/admin/konta">
      <BackLink href="/admin/konta">Wróć do listy kont</BackLink>
      <div className="grid items-start gap-4 md:gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <AccountDataForm
          account={account}
          options={options}
          roleLock={isSelf ? "Nie możesz zmienić własnej roli." : openTickets}
        />
        <div className="flex flex-col gap-4 md:gap-5">
          <PasswordResetCard userId={account.id} isSelf={isSelf} />
          <AccountStatusCard
            userId={account.id}
            name={name}
            isActive={account.isActive}
            deactivationLock={isSelf ? "Nie możesz dezaktywować własnego konta." : openTickets}
          />
        </div>
      </div>
    </Page>
  )
}
