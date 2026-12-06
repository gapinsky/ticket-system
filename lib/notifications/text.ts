import { formatTicketNumber } from "@/lib/format"

// Only these events create notifications (see createTicket and changeTicketStatus).
export function notificationText(
  event: string,
  ticket: { number: number; title: string; authorName: string },
): string {
  const number = formatTicketNumber(ticket.number)
  switch (event) {
    case "CREATED":
      return `Nowe zgłoszenie ${number} od ${ticket.authorName}: ${ticket.title}`
    case "STARTED":
      return `Zgłoszenie ${number} zmieniło status: Wysłane → W trakcie`
    case "CLOSED":
      return `Zgłoszenie ${number} zostało zamknięte i przeniesione do archiwum`
    default:
      return `Zmiana w zgłoszeniu ${number}`
  }
}
