import { Page } from "@/components/layout/page"
import { CompanyListCard } from "@/components/organization/company-list-card"
import { companyLists } from "@/lib/organization/lists"
import { requirePageRole } from "@/server/modules/auth/session"
import { getCompanyList } from "@/server/modules/organization/lists"

export default async function CompanyPage() {
  await requirePageRole("ADMIN")
  const lists = await Promise.all(
    companyLists.map(async (list) => ({ list, entries: await getCompanyList(list) })),
  )

  return (
    <Page title="Firma">
      <p className="text-sm text-muted-foreground">
        Zdefiniuj listy stanowisk i działów. Pojawią się one jako listy wyboru w formularzu konta
        użytkownika.
      </p>
      <div className="grid items-start gap-4 md:gap-5 xl:grid-cols-2">
        {lists.map(({ list, entries }) => (
          <CompanyListCard key={list} list={list} entries={entries} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Stanowiska lub działu przypisanego do pracowników nie da się usunąć bez potwierdzenia. Zmiana
        nazwy aktualizuje wszystkie konta.
      </p>
    </Page>
  )
}
