// A number with a caption, e.g. how many tickets wait for the administrator.
// The hint is dropped on a phone, where three cards have to fit in one row.
export function StatCard({
  label,
  value,
  hint,
}: {
  label: string
  value: number
  hint?: string
}) {
  return (
    <div className="rounded-xl border bg-card p-3 md:p-4">
      <p className="text-xs text-muted-foreground md:text-sm">{label}</p>
      <p className="mt-1 text-2xl font-semibold md:text-3xl">{value}</p>
      {hint && <p className="mt-1 hidden text-xs text-muted-foreground md:block">{hint}</p>}
    </div>
  )
}
