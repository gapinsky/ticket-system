import { forbidden, notFound, redirect } from "next/navigation"

import { Page } from "@/components/layout/page"
import { BackLink } from "@/components/shared/back-link"
import { EditTicketForm } from "@/components/tickets/edit-ticket-form"
import { formatTicketNumber } from "@/lib/format"
import { requirePageEmployee } from "@/server/modules/auth/session"
import { getActiveCategories } from "@/server/modules/tickets/categories"
import { getTicketDetails } from "@/server/modules/tickets/details"

export default async function EditTicketPage({ params }: PageProps<"/zgloszenie/[id]/edycja">) {
  const user = await requirePageEmployee()
  const ticket = await getTicketDetails((await params).id)
  if (!ticket) notFound()
  if (ticket.author.id !== user.id) forbidden()

  const ticketPath = `/zgloszenie/${ticket.id}`
  if (ticket.status !== "SENT") redirect(ticketPath)

  // The page only reads; the form takes the edit lock when it opens.
  const categories = await getActiveCategories(ticket.categoryId)

  return (
    <Page title={`Edycja zgłoszenia ${formatTicketNumber(ticket.number)}`} backHref={ticketPath}>
      <BackLink href={ticketPath}>Wróć do zgłoszenia</BackLink>
      <div className="w-full max-w-4xl">
        <EditTicketForm
          ticketId={ticket.id}
          values={{
            title: ticket.title,
            categoryId: ticket.categoryId,
            priority: ticket.priority,
            description: ticket.description,
          }}
          categories={categories}
        />
      </div>
    </Page>
  )
}
