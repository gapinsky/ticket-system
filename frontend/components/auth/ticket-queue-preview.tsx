import { Menu, Zap } from "lucide-react"
import { cn } from "cn"

type Priority = "Wysoki" | "Krytyczny" | "Normalny"

const priorityStyles: Record<Priority, string> = {
  Wysoki: "bg-amber-100 text-amber-800",
  Krytyczny: "bg-red-100 text-red-700",
  Normalny: "bg-blue-100 text-blue-700",
}

const tickets: { id: number; title: string; priority: Priority; suggested?: boolean }[] = [
  { id: 1039, title: "Laptop nie włącza się po aktualizacji", priority: "Wysoki", suggested: true },
  { id: 1042, title: "Brak dostępu do poczty służbowej", priority: "Krytyczny" },
  { id: 1036, title: "Wolny internet w sali 204", priority: "Normalny" },
]

export function TicketQueuePreview({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "rounded-2xl bg-white p-4 text-slate-900 shadow-xl shadow-indigo-950/30",
        className
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Menu className="size-4 text-primary" />
          Kolejka zgłoszeń
        </div>
        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
          U Ciebie 2 / 5
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {tickets.map((t) => (
          <li
            key={t.id}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm",
              t.suggested ? "bg-indigo-50 ring-1 ring-indigo-100" : "bg-slate-50"
            )}
          >
            <span className="text-slate-500">#{t.id}</span>
            <span className="min-w-0 flex-1 truncate">{t.title}</span>
            {t.suggested && (
              <span className="flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-white">
                <Zap className="size-3 text-white" />
                Wskazanie
              </span>
            )}
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                priorityStyles[t.priority]
              )}
            >
              {t.priority}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
