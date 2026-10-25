import { Check } from "lucide-react"
import { cn } from "cn"

export function Logo({
  className,
  inverted = false,
}: {
  className?: string
  /** White mark on a dark/brand background. */
  inverted?: boolean
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-lg",
          inverted ? "bg-white" : "bg-primary"
        )}
      >
        <Check
          className={cn(
            "size-4",
            inverted ? "text-primary" : "text-primary-foreground"
          )}
          strokeWidth={3}
        />
      </span>
      <span
        className={cn(
          "text-lg font-bold tracking-tight",
          inverted ? "text-white" : "text-foreground"
        )}
      >
        Ticket.io
      </span>
    </div>
  )
}
