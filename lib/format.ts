const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Europe/Warsaw",
})

// 09.10.2026
export function formatDate(date: Date): string {
  return dateFormat.format(date)
}

const timeFormat = new Intl.DateTimeFormat("pl-PL", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Warsaw",
})

// 09.10.2026, 14:45
export function formatDateTime(date: Date): string {
  return `${formatDate(date)}, ${timeFormat.format(date)}`
}

// "przed chwilą", "15 min temu", "dziś, 09:12", "02.10.2026, 11:40"
export function formatTimeAgo(date: Date, now = new Date()): string {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000)
  if (minutes < 1) return "przed chwilą"
  if (minutes < 60) return `${minutes} min temu`
  if (formatDate(date) === formatDate(now)) return `dziś, ${timeFormat.format(date)}`
  return formatDateTime(date)
}

const pluralRules = new Intl.PluralRules("pl-PL")

// plural(3, "wpis", "wpisy", "wpisów") -> "wpisy"
export function plural(count: number, one: string, few: string, many: string): string {
  const rule = pluralRules.select(count)
  return rule === "one" ? one : rule === "few" ? few : many
}

// #1044
export function formatTicketNumber(number: number): string {
  return `#${number}`
}

// "Adam Wrona" -> "AW"
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("")
}
