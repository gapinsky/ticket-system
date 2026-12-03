// Label and value pairs, one per row. Missing values show a dash.
export function DetailList({ items }: { items: [label: string, value: string | null][] }) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-4">
          <dt className="shrink-0 text-muted-foreground">{label}</dt>
          <dd className="text-right font-medium wrap-anywhere">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  )
}
