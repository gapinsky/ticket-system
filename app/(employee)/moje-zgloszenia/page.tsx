import { Page } from "@/components/layout/page"
import { PillTabs } from "@/components/shared/pill-tabs"
import { NewTicketLink } from "@/components/tickets/new-ticket-link"
import { TicketFilters } from "@/components/tickets/ticket-filters"
import { TicketList } from "@/components/tickets/ticket-list"
import { filterParamNames, ticketListFiltersSchema } from "@/lib/tickets/filters"
import { requirePageEmployee } from "@/server/modules/auth/session"
import { getEmployeeTicketList } from "@/server/modules/tickets/employee-list"

export default async function MyTicketsPage({ searchParams }: PageProps<"/moje-zgloszenia">) {
  const user = await requirePageEmployee()

  const filters = ticketListFiltersSchema.parse(await searchParams)
  const { counts, categories, items } = await getEmployeeTicketList(user.id, filters)

  const archive = filters.widok === "archiwum"
  const filtered = filterParamNames.some((name) => Boolean(filters[name]))

  return (
    <Page title="Moje zgłoszenia" actions={<NewTicketLink className="hidden md:inline-flex" />}>
      <PillTabs
        tabs={[
          {
            label: "Aktywne",
            count: counts.active,
            href: "/moje-zgloszenia",
            active: !archive,
          },
          {
            label: "Archiwum",
            count: counts.archive,
            href: "/moje-zgloszenia?widok=archiwum",
            active: archive,
          },
        ]}
      />

      {/* Another tab starts with clean filters, so the form is created again (key). */}
      <TicketFilters key={filters.widok} categories={categories} />

      <TicketList
        items={items}
        basePath="/zgloszenie"
        dateColumn={archive ? "closed" : "created"}
        showAuthor={false}
        empty={
          filtered
            ? { title: "Brak zgłoszeń", description: "Żadne zgłoszenie nie pasuje do wybranych filtrów." }
            : archive
              ? { title: "Archiwum jest puste", description: "Zamknięte zgłoszenia pojawią się tutaj." }
              : { title: "Brak aktywnych zgłoszeń", description: "Zgłoś problem, a pojawi się na tej liście." }
        }
      />

      {items.length > 0 && (
        <p className="hidden text-xs text-muted-foreground md:block">
          Kliknij zgłoszenie, aby zobaczyć szczegóły i historię zmian. Zgłoszenie ze statusem
          Wysłane możesz edytować lub usunąć.
        </p>
      )}

      <NewTicketLink className="h-10 w-full md:hidden" />
    </Page>
  )
}
