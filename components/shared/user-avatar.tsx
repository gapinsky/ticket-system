import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { initials } from "@/lib/format"

// A person's initials in a circle.
export function UserAvatar({ name, size }: { name: string; size?: "sm" | "default" | "lg" }) {
  return (
    <Avatar size={size}>
      <AvatarFallback className="bg-primary/10 text-[10px] font-medium text-primary">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
