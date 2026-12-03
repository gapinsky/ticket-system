import { Badge } from "@/components/ui/badge"
import { priorityLabels, type TicketPriority } from "@/lib/tickets/priority"

const styles: Record<TicketPriority, string> = {
  LOW: "bg-slate-100 text-slate-600",
  NORMAL: "bg-teal-100 text-teal-700",
  HIGH: "bg-amber-100 text-amber-700",
  CRITICAL: "bg-red-100 text-red-700",
}

export function TicketPriorityBadge({ priority }: { priority: TicketPriority }) {
  return <Badge className={styles[priority]}>{priorityLabels[priority]}</Badge>
}
