import { Page } from "@/components/layout/page"
import { BackLink } from "@/components/shared/back-link"
import { CreateAccountForm } from "@/components/users/create-account-form"
import { requirePageRole } from "@/server/modules/auth/session"
import { getAccountFormOptions } from "@/server/modules/users/account-form"

export default async function NewAccountPage() {
  await requirePageRole("ADMIN")
  const options = await getAccountFormOptions()

  return (
    <Page title="Nowe konto" backHref="/admin/konta">
      <BackLink href="/admin/konta">Wróć do listy kont</BackLink>
      <div className="w-full max-w-4xl">
        <CreateAccountForm options={options} />
      </div>
    </Page>
  )
}
