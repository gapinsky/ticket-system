"use client"

import { Search } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { filterParamNames } from "@/lib/tickets/filters"
import { priorityLabels, ticketPriorities } from "@/lib/tickets/priority"
import { statusLabels, ticketStatuses } from "@/lib/tickets/status"

const ALL = "all"

type Option = { value: string; label: string }

function FilterSelect({
  label,
  allLabel,
  options,
  value,
  onChange,
}: {
  label: string
  allLabel: string
  options: Option[]
  value: string | null
  onChange: (value: string | null) => void
}) {
  const items = [{ value: ALL, label: allLabel }, ...options]

  return (
    <Select
      value={value ?? ALL}
      items={items}
      onValueChange={(next) => onChange(next === ALL ? null : next)}
    >
      <SelectTrigger aria-label={label} className="h-9 w-full md:w-44">
        <SelectValue>
          {(selected: string | null) =>
            selected && selected !== ALL ? (
              items.find((item) => item.value === selected)?.label
            ) : (
              // Nothing chosen: the name of the filter, so the closed select says what it is for.
              <>
                <span className="md:hidden">{label}</span>
                <span className="hidden md:inline">{label}: wszystkie</span>
              </>
            )
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// Search and filters of a ticket list. Every change goes to the URL (see lib/tickets/filters.ts),
// and the server renders the list again. The tab (`widok`) is kept.
export function TicketFilters({ categories }: { categories: { id: string; name: string }[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()
  const [query, setQuery] = useState(searchParams.get("q") ?? "")
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(searchTimer.current), [])

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams)
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    const queryString = next.toString()
    startTransition(() => router.replace(queryString ? `${pathname}?${queryString}` : pathname))
  }

  function onSearch(value: string) {
    setQuery(value)
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => update({ q: value.trim() || null }), 300)
  }

  function clear() {
    clearTimeout(searchTimer.current)
    setQuery("")
    update(Object.fromEntries(filterParamNames.map((name) => [name, null])))
  }

  const hasFilters = filterParamNames.some((name) => searchParams.get(name))

  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-center">
      <div className="relative md:min-w-64 md:flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Szukaj po numerze, tytule lub opisie…"
          aria-label="Szukaj zgłoszeń"
          className="h-9 bg-card pl-9"
        />
      </div>
      <div className="grid grid-cols-3 gap-2 md:flex">
        <FilterSelect
          label="Status"
          allLabel="Wszystkie statusy"
          options={ticketStatuses.map((status) => ({ value: status, label: statusLabels[status] }))}
          value={searchParams.get("status")}
          onChange={(value) => update({ status: value })}
        />
        <FilterSelect
          label="Kategoria"
          allLabel="Wszystkie kategorie"
          options={categories.map((category) => ({ value: category.id, label: category.name }))}
          value={searchParams.get("kategoria")}
          onChange={(value) => update({ kategoria: value })}
        />
        <FilterSelect
          label="Priorytet"
          allLabel="Wszystkie priorytety"
          options={ticketPriorities.map((priority) => ({
            value: priority,
            label: priorityLabels[priority],
          }))}
          value={searchParams.get("priorytet")}
          onChange={(value) => update({ priorytet: value })}
        />
      </div>
      {hasFilters && (
        <Button variant="link" size="sm" onClick={clear} className="self-start md:self-auto">
          Wyczyść filtry
        </Button>
      )}
    </div>
  )
}
