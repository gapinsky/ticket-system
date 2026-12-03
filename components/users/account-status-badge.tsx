import { Badge } from "@/components/ui/badge"

export function AccountStatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge className={isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"}>
      {isActive ? "Aktywne" : "Nieaktywne"}
    </Badge>
  )
}
