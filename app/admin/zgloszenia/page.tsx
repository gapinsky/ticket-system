import { Page } from "@/components/layout/page"
import { PillTabs } from "@/components/shared/pill-tabs"
import { StatCard } from "@/components/shared/stat-card"
import { TicketFilters } from "@/components/tickets/ticket-filters"
import { TicketList } from "@/components/tickets/ticket-list"
import { ticketListFiltersSchema, filterParamNames } from "@/lib/tickets/filters"
import { getAdminTicketOverview } from "@/server/modules/tickets/admin-list"
import { requirePageRole } from "@/server/modules/auth/session"

export default async function AdminTicketsPage({ searchParams }: PageProps<"/admin/zgloszenia">) {
  await requirePageRole("ADMIN")

  const filters = ticketListFiltersSchema.parse(await searchParams)
  const { stats, counts, categories, items } = await getAdminTicketOverview(filters)

  const archive = filters.widok === "archiwum"
  const filtered = filterParamNames.some((name) => Boolean(filters[name]))

  return (
    <Page title="Zgłoszenia">
      <div className="grid grid-cols-3 gap-3 md:gap-4">
        <StatCard label="Wysłane" value={stats.sent} hint="Nowe zgłoszenia do obsłużenia" />
        <StatCard label="W trakcie" value={stats.inProgress} hint="W realizacji" />
        <StatCard
          label="Zamknięte w tym tygodniu"
          value={stats.closedThisWeek}
          hint="Przeniesione do archiwum"
        />
      </div>

      <PillTabs
        tabs={[
          {
            label: "Aktywne",
            count: counts.active,
            href: "/admin/zgloszenia",
            active: !archive,
          },
          {
            label: "Archiwum",
            count: counts.archive,
            href: "/admin/zgloszenia?widok=archiwum",
            active: archive,
          },
        ]}
      />

      {/* Another tab starts with clean filters, so the form is created again (key). */}
      <TicketFilters key={filters.widok} categories={categories} />

      <TicketList
        items={items}
        basePath="/admin/zgloszenie"
        dateColumn={archive ? "closed" : "created"}
        empty={
          filtered
            ? { title: "Brak zgłoszeń", description: "Żadne zgłoszenie nie pasuje do wybranych filtrów." }
            : archive
              ? { title: "Archiwum jest puste", description: "Zamknięte zgłoszenia pojawią się tutaj." }
              : { title: "Brak aktywnych zgłoszeń", description: "Nowe zgłoszenia pojawią się tutaj." }
        }
      />

      <p className="text-xs text-muted-foreground">
        {archive
          ? "Zgłoszenia ze statusem Zamknięte, tylko do odczytu. Historia zmian pozostaje dostępna."
          : "Nowe zgłoszenia pojawiają się na liście w czasie rzeczywistym. Kliknij zgłoszenie, aby zmienić jego status."}
      </p>
    </Page>
  )
}
