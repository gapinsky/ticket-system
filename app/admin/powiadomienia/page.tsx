import { Page } from "@/components/layout/page"
import { NotificationInbox } from "@/components/notifications/notification-inbox"
import { requirePageRole } from "@/server/modules/auth/session"

export default async function AdminNotificationsPage() {
  await requirePageRole("ADMIN")

  return (
    <Page title="Powiadomienia" backHref="/admin/zgloszenia">
      <NotificationInbox />
    </Page>
  )
}
