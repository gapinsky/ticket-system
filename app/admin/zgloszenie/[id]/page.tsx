import { notFound } from "next/navigation"

import { Page } from "@/components/layout/page"
import { BackLink } from "@/components/shared/back-link"
import { DetailList } from "@/components/shared/detail-list"
import { SectionCard } from "@/components/shared/section-card"
import { StatusChangeCard } from "@/components/tickets/status-change-card"
import { TicketHistory } from "@/components/tickets/ticket-history"
import { TicketProgress } from "@/components/tickets/ticket-progress"
import { TicketSummary } from "@/components/tickets/ticket-summary"
import { formatTicketNumber } from "@/lib/format"
import { requirePageRole } from "@/server/modules/auth/session"
import { getTicketDetails } from "@/server/modules/tickets/details"

export default async function AdminTicketPage({ params }: PageProps<"/admin/zgloszenie/[id]">) {
  const admin = await requirePageRole("ADMIN")
  const ticket = await getTicketDetails((await params).id)
  if (!ticket) notFound()

  // The server refuses these changes anyway; here the administrator learns why beforehand.
  let blocked: string | undefined
  if (ticket.status === "SENT" && ticket.locked) {
    blocked = "Autor właśnie edytuje zgłoszenie, więc nie można jeszcze rozpocząć realizacji."
  } else if (ticket.status === "IN_PROGRESS" && ticket.assignee?.id !== admin.id) {
    blocked = `Zgłoszenie może zamknąć tylko ${ticket.assignee?.name}, bo ta osoba rozpoczęła realizację.`
  }

  const { author } = ticket
  const closed = ticket.status === "CLOSED"

  return (
    <Page title={`Zgłoszenie ${formatTicketNumber(ticket.number)}`} backHref="/admin/zgloszenia">
      <BackLink href="/admin/zgloszenia">Wróć do listy</BackLink>
      {/* Two columns on a wide screen; below that one column in the order of `order-*`. */}
      <div className="flex flex-col gap-4 xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start xl:gap-5">
        <div className="contents xl:flex xl:flex-col xl:gap-5">
          <TicketSummary ticket={ticket} className="order-1" />
          <TicketHistory entries={ticket.history} className="order-4" />
          <SectionCard title="Autor zgłoszenia" className="order-5">
            <DetailList
              items={[
                ["Imię i nazwisko", author.name],
                ["E-mail", author.email],
                ["Stanowisko", author.positionName],
                ["Dział", author.departmentName],
                ["Numer biura", author.officeNumber],
                ["Telefon", author.phone],
              ]}
            />
          </SectionCard>
        </div>
        <div className="contents xl:flex xl:flex-col xl:gap-5">
          {closed ? (
            <SectionCard title="Zmiana statusu" className="order-2">
              <p className="text-sm text-muted-foreground">
                Zgłoszenie jest zamknięte i dostępne tylko do odczytu.
              </p>
            </SectionCard>
          ) : (
            <StatusChangeCard
              // A new status starts the card again.
              key={ticket.status}
              ticketId={ticket.id}
              ticketNumber={ticket.number}
              authorName={author.name}
              status={ticket.status}
              blocked={blocked}
              className="order-2"
            />
          )}
          <TicketProgress ticket={ticket} className="order-3" />
        </div>
      </div>
    </Page>
  )
}
