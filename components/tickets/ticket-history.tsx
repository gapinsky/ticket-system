import { cn } from "cn"

import { SectionCard } from "@/components/shared/section-card"
import { formatDateTime } from "@/lib/format"
import { priorityLabels, type TicketPriority } from "@/lib/tickets/priority"
import { statusLabels } from "@/lib/tickets/status"
import type { TicketHistoryEntry } from "@/lib/tickets/types"

const eventLabels: Record<TicketHistoryEntry["type"], string> = {
  CREATED: "Utworzenie zgłoszenia",
  EDITED: "Edycja zgłoszenia",
  STARTED: "Zmiana statusu",
  CLOSED: "Zmiana statusu",
  DELETED: "Usunięcie zgłoszenia",
}

const fieldLabels = {
  TITLE: "Tytuł",
  DESCRIPTION: "Opis",
  CATEGORY: "Kategoria",
  PRIORITY: "Priorytet",
}

function describe(entry: TicketHistoryEntry): string[] {
  if (entry.type === "CREATED") return [`Status: ${statusLabels.SENT}`]
  if (entry.type === "STARTED") return [`Status: ${statusLabels.SENT} → ${statusLabels.IN_PROGRESS}`]
  if (entry.type === "CLOSED") return [`Status: ${statusLabels.IN_PROGRESS} → ${statusLabels.CLOSED}`]

  return entry.changes.map(({ field, from, to }) => {
    // A long description would drown the history; it is enough to say that it changed.
    if (field === "DESCRIPTION") return "Zmieniono opis"
    const text = (value: string) =>
      field === "PRIORITY" ? priorityLabels[value as TicketPriority] : value
    return `${fieldLabels[field]}: ${from === null ? "—" : text(from)} → ${text(to)}`
  })
}

const plural = new Intl.PluralRules("pl-PL")
const entryWord: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "wpis", few: "wpisy" }

// Written by the system, newest first (F19).
export function TicketHistory({
  entries,
  className,
}: {
  entries: TicketHistoryEntry[]
  className?: string
}) {
  return (
    <SectionCard
      title="Historia zmian"
      aside={
        <span className="text-right text-xs text-muted-foreground">
          {entries.length} {entryWord[plural.select(entries.length)] ?? "wpisów"} · zapis
          automatyczny, bez możliwości edycji
        </span>
      }
      className={className}
    >
      <ol className="flex flex-col gap-3">
        {entries.map((entry, index) => (
          <li key={entry.id} className="flex gap-3 text-sm">
            <span
              className={cn(
                "mt-1.5 size-2 shrink-0 rounded-full",
                index === 0 ? "bg-primary" : "bg-border"
              )}
            />
            <div className="min-w-0">
              <p className="font-medium">{eventLabels[entry.type]}</p>
              <p className="text-xs text-muted-foreground">
                {formatDateTime(entry.at)} · {entry.by}
              </p>
              {describe(entry).map((line) => (
                <p key={line} className="text-xs wrap-anywhere">
                  {line}
                </p>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </SectionCard>
  )
}
