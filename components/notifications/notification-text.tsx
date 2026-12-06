import { cn } from "cn"

import { formatTimeAgo } from "@/lib/format"
import type { NotificationItem } from "@/lib/notifications/types"

// One notification: a dot (colored when unread), the text and how long ago.
export function NotificationText({ item }: { item: NotificationItem }) {
  return (
    <span className="flex min-w-0 gap-2.5">
      <span
        aria-hidden
        className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", item.read ? "bg-border" : "bg-primary")}
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={cn("text-sm wrap-anywhere", !item.read && "font-medium")}>
          {!item.read && <span className="sr-only">Nieprzeczytane: </span>}
          {item.text}
        </span>
        <span className="text-xs text-muted-foreground">{formatTimeAgo(new Date(item.at))}</span>
      </span>
    </span>
  )
}
