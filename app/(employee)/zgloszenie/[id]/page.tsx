import { forbidden, notFound } from "next/navigation"

import { Page } from "@/components/layout/page"
import { BackLink } from "@/components/shared/back-link"
import { DetailList } from "@/components/shared/detail-list"
import { SectionCard } from "@/components/shared/section-card"
import { TicketActionsCard } from "@/components/tickets/ticket-actions-card"
import { TicketHistory } from "@/components/tickets/ticket-history"
import { TicketProgress } from "@/components/tickets/ticket-progress"
import { TicketSummary } from "@/components/tickets/ticket-summary"
import { formatTicketNumber } from "@/lib/format"
import { requirePageEmployee } from "@/server/modules/auth/session"
import { getTicketDetails } from "@/server/modules/tickets/details"

export default async function MyTicketPage({ params }: PageProps<"/zgloszenie/[id]">) {
  const user = await requirePageEmployee()
  const ticket = await getTicketDetails((await params).id)
  if (!ticket) notFound()
  // Employees see only the tickets they reported.
  if (ticket.author.id !== user.id) forbidden()

  return (
    <Page title={`Zgłoszenie ${formatTicketNumber(ticket.number)}`} backHref="/moje-zgloszenia">
      <BackLink href="/moje-zgloszenia">Wróć do listy</BackLink>
      <div className="flex flex-col gap-4 xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start xl:gap-5">
        <div className="contents xl:flex xl:flex-col xl:gap-5">
          <TicketSummary ticket={ticket} className="order-1" />
          <TicketHistory entries={ticket.history} className="order-3" />
        </div>
        <div className="contents xl:flex xl:flex-col xl:gap-5">
          {ticket.status === "SENT" && (
            <TicketActionsCard ticketId={ticket.id} ticketNumber={ticket.number} className="order-2" />
          )}
          <TicketProgress ticket={ticket} className="order-2" />
          <SectionCard title="Autor zgłoszenia" className="order-4">
            <DetailList
              items={[
                ["Imię i nazwisko", ticket.author.name],
                ["E-mail", ticket.author.email],
              ]}
            />
          </SectionCard>
        </div>
      </div>
    </Page>
  )
}
