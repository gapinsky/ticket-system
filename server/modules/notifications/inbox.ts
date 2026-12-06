import "server-only"

import { z } from "zod"

import { notificationText } from "@/lib/notifications/text"
import type { NotificationList } from "@/lib/notifications/types"
import type { CurrentUser } from "@/server/modules/auth/session"
import { db } from "@/server/db"

const KEEP_DAYS = 30
const LIST_LIMIT = 50

// F18. What the user can still see: their own notifications from the last 30 days,
// without those about tickets deleted in the meantime.
function visible(userId: string) {
  const since = new Date(Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000)
  return { recipientId: userId, history: { createdAt: { gte: since }, ticket: { deletedAt: null } } }
}

export async function getNotifications(user: CurrentUser): Promise<NotificationList> {
  const ticketPath = user.role === "ADMIN" ? "/admin/zgloszenie" : "/zgloszenie"
  const [rows, unread] = await Promise.all([
    db.notification.findMany({
      where: visible(user.id),
      orderBy: [{ history: { createdAt: "desc" } }, { historyId: "desc" }],
      take: LIST_LIMIT,
      select: {
        historyId: true,
        readAt: true,
        history: {
          select: {
            eventType: true,
            createdAt: true,
            ticket: {
              select: {
                id: true,
                ticketNumber: true,
                title: true,
                author: { select: { name: true } },
              },
            },
          },
        },
      },
    }),
    db.notification.count({ where: { ...visible(user.id), readAt: null } }),
  ])

  return {
    unread,
    items: rows.map(({ historyId, readAt, history }) => ({
      id: historyId,
      text: notificationText(history.eventType, {
        number: history.ticket.ticketNumber,
        title: history.ticket.title,
        authorName: history.ticket.author.name,
      }),
      href: `${ticketPath}/${history.ticket.id}`,
      at: history.createdAt.toISOString(),
      read: readAt !== null,
    })),
  }
}

// Changes whenever the list does: something new, something read, a ticket deleted.
export async function getNotificationSignature(userId: string): Promise<string> {
  const [latest, total, unread] = await Promise.all([
    db.notification.findFirst({
      where: visible(userId),
      orderBy: [{ history: { createdAt: "desc" } }, { historyId: "desc" }],
      select: { historyId: true },
    }),
    db.notification.count({ where: visible(userId) }),
    db.notification.count({ where: { ...visible(userId), readAt: null } }),
  ])
  return `${latest?.historyId ?? "-"}:${total}:${unread}`
}

// The recipient is part of the condition, so nobody marks someone else's notification.
export async function markRead(userId: string, historyId?: string) {
  if (historyId !== undefined && !z.uuid().safeParse(historyId).success) return
  await db.notification.updateMany({
    where: { recipientId: userId, historyId, readAt: null },
    data: { readAt: new Date() },
  })
}
