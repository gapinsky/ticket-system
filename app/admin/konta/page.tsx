import { Page } from "@/components/layout/page"
import { AccountCardList } from "@/components/users/account-card-list"
import { AccountTable } from "@/components/users/account-table"
import { AddAccountLink } from "@/components/users/add-account-link"
import { requirePageRole } from "@/server/modules/auth/session"
import { getAccountList } from "@/server/modules/users/account-list"

export default async function AdminAccountsPage() {
  await requirePageRole("ADMIN")

  // Never empty: the signed-in administrator is on the list.
  const accounts = await getAccountList()

  return (
    <Page
      title="Konta użytkowników"
      shortTitle="Konta"
      actions={<AddAccountLink className="hidden md:inline-flex" />}
    >
      <div className="hidden md:block">
        <AccountTable accounts={accounts} />
      </div>
      <div className="md:hidden">
        <AccountCardList accounts={accounts} />
      </div>

      <AddAccountLink className="h-10 w-full md:hidden" />

      <p className="hidden text-xs text-muted-foreground md:block">
        Lista nie pokazuje haseł. Konta nie są usuwane — można je dezaktywować.
      </p>
    </Page>
  )
}
