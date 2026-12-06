"use client"

import { cn } from "cn"
import { Bell } from "lucide-react"
import Link from "next/link"

import { NotificationText } from "@/components/notifications/notification-text"
import { useNotifications } from "@/components/notifications/notifications-provider"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { plural } from "@/lib/format"

// The bell in the top bar: a list under it on a computer, a link to the page on a phone.
export function NotificationBell() {
  const { list, pagePath, markRead, markAllRead } = useNotifications()
  const unread = list?.unread ?? 0
  const label = unread
    ? `Powiadomienia: ${unread} ${plural(unread, "nieprzeczytane", "nieprzeczytane", "nieprzeczytanych")}`
    : "Powiadomienia"

  const content = (
    <>
      <Bell className="size-4" />
      {unread > 0 && <span className="text-xs font-medium">{unread}</span>}
    </>
  )

  return (
    <>
      <Link href={pagePath} aria-label={label} className="flex items-center gap-1 md:hidden">
        {content}
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={label}
          render={<Button variant="outline" size="sm" className="hidden rounded-full md:inline-flex" />}
        >
          {content}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="max-h-[min(28rem,var(--available-height))] w-88 p-0">
          <div className="flex items-center justify-between gap-3 border-b px-3 py-1.5">
            <span className="text-sm font-semibold">Powiadomienia</span>
            {unread > 0 && (
              <DropdownMenuItem
                closeOnClick={false}
                onClick={markAllRead}
                className="cursor-pointer text-xs text-primary"
              >
                Oznacz wszystkie jako przeczytane
              </DropdownMenuItem>
            )}
          </div>
          {list?.items.map((item) => (
            <DropdownMenuItem
              key={item.id}
              onClick={() => markRead(item.id)}
              render={<Link href={item.href} />}
              className={cn(
                "cursor-pointer items-start rounded-none border-b px-3 py-2.5 last:border-b-0",
                !item.read && "bg-primary/5",
              )}
            >
              <NotificationText item={item} />
            </DropdownMenuItem>
          ))}
          {!list?.items.length && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              {list ? "Nie masz powiadomień." : "Wczytywanie…"}
            </p>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
