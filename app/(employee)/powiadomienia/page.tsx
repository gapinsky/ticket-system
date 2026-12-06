import { Page } from "@/components/layout/page"
import { NotificationInbox } from "@/components/notifications/notification-inbox"
import { requirePageEmployee } from "@/server/modules/auth/session"

export default async function MyNotificationsPage() {
  await requirePageEmployee()

  return (
    <Page title="Powiadomienia" backHref="/moje-zgloszenia">
      <NotificationInbox />
    </Page>
  )
}
