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
