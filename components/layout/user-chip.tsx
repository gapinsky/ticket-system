import { UserAvatar } from "@/components/shared/user-avatar"

// Initials in a circle and the full name, in the top bar.
export function UserChip({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2">
      <UserAvatar name={name} size="sm" />
      <span className="text-sm font-medium">{name}</span>
    </div>
  )
}
