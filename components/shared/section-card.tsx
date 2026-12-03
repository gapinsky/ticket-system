import { cn } from "cn"

// A white block of a page, optionally with a heading.
export function SectionCard({
  title,
  aside,
  className,
  children,
}: {
  title?: React.ReactNode
  // Shown at the right end of the heading.
  aside?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 md:p-5", className)}>
      {title && (
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}
