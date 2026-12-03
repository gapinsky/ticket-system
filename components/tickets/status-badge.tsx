import { Badge } from "@/components/ui/badge"
import { statusLabels, type TicketStatus } from "@/lib/tickets/status"

const styles: Record<TicketStatus, string> = {
  SENT: "bg-blue-100 text-blue-700",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  CLOSED: "bg-green-100 text-green-700",
}

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return <Badge className={styles[status]}>{statusLabels[status]}</Badge>
}
