"use client"

import { cn } from "cn"
import { Bell } from "lucide-react"
import Link from "next/link"

import { NotificationText } from "@/components/notifications/notification-text"
import { useNotifications } from "@/components/notifications/notifications-provider"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { plural } from "@/lib/format"

// The notifications page (A.37, A.42): all of them as cards.
export function NotificationInbox() {
  const { list, markRead, markAllRead } = useNotifications()

  if (!list) return <p className="text-sm text-muted-foreground">Wczytywanie…</p>
  if (list.items.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="Brak powiadomień"
        description="Powiadomienia z ostatnich 30 dni pojawią się tutaj."
      />
    )
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <p className="text-sm text-muted-foreground">
          {list.unread}{" "}
          {plural(list.unread, "nieprzeczytane", "nieprzeczytane", "nieprzeczytanych")}
        </p>
        {list.unread > 0 && (
          <Button variant="link" size="sm" onClick={markAllRead} className="px-0">
            Oznacz wszystkie jako przeczytane
          </Button>
        )}
      </div>

      <ul className="flex flex-col gap-3">
        {list.items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              onClick={() => markRead(item.id)}
              className={cn(
                "block rounded-xl border bg-card p-3.5 active:bg-accent",
                !item.read && "border-primary/20 bg-primary/5",
              )}
            >
              <NotificationText item={item} />
            </Link>
          </li>
        ))}
      </ul>

      <p className="text-xs text-muted-foreground">
        Powiadomienia pojawiają się w aplikacji w czasie rzeczywistym.
      </p>
    </div>
  )
}
