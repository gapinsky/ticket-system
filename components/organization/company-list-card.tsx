"use client"

import { Pencil, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { NameForm } from "@/components/organization/name-form"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { SectionCard } from "@/components/shared/section-card"
import { Button } from "@/components/ui/button"
import { sendJson } from "@/lib/api-client"
import { plural } from "@/lib/format"
import { companyListText, type CompanyEntry, type CompanyList } from "@/lib/organization/lists"

const dangerButton = "border-destructive/40 bg-card text-destructive hover:bg-destructive/10 hover:text-destructive"

// One dictionary: a field for a new entry and the entries with "edit" and "delete".
export function CompanyListCard({ list, entries }: { list: CompanyList; entries: CompanyEntry[] }) {
  const router = useRouter()
  const [editing, setEditing] = useState<string | null>(null)
  const text = companyListText[list]
  const url = `/api/company/${list}`

  function warning({ people }: CompanyEntry) {
    if (people === 0) return text.unused
    const assigned = plural(people, "jest przypisana 1 osoba", `są przypisane ${people} osoby`, `jest przypisanych ${people} osób`)
    return `${text.assignedTo} ${assigned}. Po usunięciu zawartość pola „${text.field}” zostanie pusta.`
  }

  async function remove(entry: CompanyEntry) {
    const result = await sendJson("DELETE", `${url}/${entry.id}`)
    if (result.ok) toast.success("Usunięto", { description: entry.name })
    else toast.error("Nie udało się usunąć", { description: result.error.message })
    router.refresh()
  }

  return (
    <SectionCard
      title={
        <>
          {text.title}
          <span className="text-xs font-normal text-muted-foreground">
            {entries.length} {plural(entries.length, "pozycja", "pozycje", "pozycji")}
          </span>
        </>
      }
    >
      <p className="-mt-3 text-xs text-muted-foreground">
        Wybierane w polu „{text.field}” przy tworzeniu i edycji konta.
      </p>
      <NameForm
        url={url}
        method="POST"
        label={text.addLabel}
        placeholder={text.placeholder}
        submitLabel="Dodaj"
        onSaved={() => router.refresh()}
      />
      <ul aria-label={text.title} className="flex flex-col divide-y">
        {entries.map((entry) => {
          const people = `${entry.people} ${plural(entry.people, "osoba", "osoby", "osób")}`
          return (
            <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
              {editing === entry.id ? (
                <NameForm
                  url={`${url}/${entry.id}`}
                  method="PATCH"
                  initial={entry.name}
                  label={`Nowa nazwa: ${entry.name}`}
                  submitLabel="Zapisz"
                  onSaved={() => {
                    setEditing(null)
                    router.refresh()
                  }}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <div className="flex items-center gap-2 text-sm">
                  <div className="min-w-0 flex-1 md:flex md:items-center md:justify-between md:gap-3">
                    <p className="font-medium wrap-anywhere">{entry.name}</p>
                    <p className="shrink-0 text-xs text-muted-foreground">{people}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-card max-md:size-9 max-md:p-0"
                    aria-label={`Edytuj: ${entry.name}`}
                    onClick={() => setEditing(entry.id)}
                  >
                    <Pencil className="md:hidden" />
                    <span className="max-md:hidden">Edytuj</span>
                  </Button>
                  <ConfirmDialog
                    trigger={
                      <Button
                        variant="outline"
                        size="icon-sm"
                        className="bg-card text-destructive hover:text-destructive max-md:size-9"
                        aria-label={`Usuń: ${entry.name}`}
                      >
                        <Trash2 />
                      </Button>
                    }
                    title={`${text.deleteQuestion} „${entry.name}”?`}
                    description={warning(entry)}
                    confirmLabel={text.deleteLabel}
                    confirmVariant="outline"
                    confirmClassName={dangerButton}
                    onConfirm={() => remove(entry)}
                  />
                </div>
              )}
            </li>
          )
        })}
        {entries.length === 0 && (
          <li className="text-sm text-muted-foreground">Lista jest pusta.</li>
        )}
      </ul>
    </SectionCard>
  )
}
