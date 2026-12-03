import { Page } from "@/components/layout/page"
import { BackLink } from "@/components/shared/back-link"
import { NewTicketForm } from "@/components/tickets/new-ticket-form"
import { requirePageEmployee } from "@/server/modules/auth/session"
import { getActiveCategories } from "@/server/modules/tickets/categories"

export default async function NewTicketPage() {
  await requirePageEmployee()
  const categories = await getActiveCategories()

  return (
    <Page title="Nowe zgłoszenie" backHref="/moje-zgloszenia">
      <BackLink href="/moje-zgloszenia">Wróć do listy</BackLink>
      <div className="w-full max-w-4xl">
        <NewTicketForm categories={categories} />
      </div>
    </Page>
  )
}
