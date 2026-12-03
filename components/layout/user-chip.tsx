import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { initials } from "@/lib/format"

// Initials in a circle and the full name, in the top bar.
export function UserChip({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2">
      <Avatar size="sm">
        <AvatarFallback className="bg-primary/10 text-[10px] font-medium text-primary">
          {initials(name)}
        </AvatarFallback>
      </Avatar>
      <span className="text-sm font-medium">{name}</span>
    </div>
  )
}
