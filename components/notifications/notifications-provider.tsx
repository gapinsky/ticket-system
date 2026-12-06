"use client"

import { createContext, use, useRef, useState } from "react"
import { toast } from "sonner"

import { useNotificationStream } from "@/components/notifications/use-notification-stream"
import { useRefreshWhenActive } from "@/components/notifications/use-refresh-when-active"
import { sendJson } from "@/lib/api-client"
import type { NotificationList } from "@/lib/notifications/types"
import { notificationsPath } from "@/lib/routes"
import type { AppRole } from "@/lib/roles"

type Notifications = {
  // Null until the first load.
  list: NotificationList | null
  // The page with all of them.
  pagePath: string
  markRead: (id: string) => void
  markAllRead: () => void
}

const NotificationsContext = createContext<Notifications | null>(null)

export function useNotifications(): Notifications {
  const value = use(NotificationsContext)
  if (!value) throw new Error("NotificationsProvider is missing")
  return value
}

// F18. One connection and one list for the whole panel: the bell and the notifications page share them.
export function NotificationsProvider({
  role,
  children,
}: {
  role: AppRole
  children: React.ReactNode
}) {
  const [list, setList] = useState<NotificationList | null>(null)
  const signature = useRef<string>(null)
  const refreshPage = useRefreshWhenActive()

  async function load() {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" })
      if (response.ok) setList(await response.json())
    } catch {
      // No connection: the next message from the stream tries again.
    }
  }

  useNotificationStream((next) => {
    if (next === signature.current) return
    const first = signature.current === null
    signature.current = next
    void load()
    // The page under the bell shows the same tickets, so it is loaded again too.
    if (!first) refreshPage()
  })

  // Shown at once; if saving fails, the list from the server comes back.
  async function save(url: string, isTarget: (id: string) => boolean) {
    setList((current) => {
      if (!current) return current
      const items = current.items.map((item) => (isTarget(item.id) ? { ...item, read: true } : item))
      const marked = items.filter((item, index) => item.read && !current.items[index].read).length
      return { items, unread: Math.max(0, current.unread - marked) }
    })
    const result = await sendJson("PATCH", url)
    if (!result.ok) {
      toast.error(result.error.message)
      await load()
    }
  }

  return (
    <NotificationsContext
      value={{
        list,
        pagePath: notificationsPath(role),
        markRead: (id) => {
          if (list?.items.some((item) => item.id === id && !item.read)) {
            void save(`/api/notifications/${id}`, (other) => other === id)
          }
        },
        markAllRead: () => {
          void save("/api/notifications", () => true).then(load)
        },
      }}
    >
      {children}
    </NotificationsContext>
  )
}
