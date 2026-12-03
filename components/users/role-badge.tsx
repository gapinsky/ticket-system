import { Badge } from "@/components/ui/badge"
import { roleLabels, type AppRole } from "@/lib/roles"

const styles: Record<AppRole, string> = {
  USER: "bg-slate-100 text-slate-600",
  ADMIN: "bg-primary/10 text-primary",
}

export function RoleBadge({ role }: { role: AppRole }) {
  return <Badge className={styles[role]}>{roleLabels[role]}</Badge>
}
