export type NotificationItem = {
  // The history entry the notification points to.
  id: string
  text: string
  // The ticket page for the recipient.
  href: string
  // ISO date, because the list travels as JSON.
  at: string
  read: boolean
}

export type NotificationList = {
  items: NotificationItem[]
  // Counts all unread ones, also those beyond the length of the list.
  unread: number
}
