"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { SectionCard } from "@/components/shared/section-card"
import { Button } from "@/components/ui/button"
import { AccountStatusBadge } from "@/components/users/account-status-badge"
import { sendJson } from "@/lib/api-client"

const dangerButton = "border-destructive/40 bg-card text-destructive hover:bg-destructive/10 hover:text-destructive"

// Deactivating and reactivating. Accounts are never deleted.
export function AccountStatusCard({
  userId,
  name,
  isActive,
  deactivationLock,
}: {
  userId: string
  name: string
  isActive: boolean
  // Why the account cannot be deactivated, if it cannot.
  deactivationLock?: string
}) {
  const router = useRouter()

  async function setActive(next: boolean) {
    const result = await sendJson("PUT", `/api/users/${userId}/status`, { isActive: next })
    if (!result.ok) {
      toast.error("Nie udało się zmienić statusu konta", { description: result.error.message })
    } else {
      toast.success(next ? "Konto aktywowane" : "Konto dezaktywowane", { description: name })
    }
    router.refresh()
  }

  return (
    <SectionCard title="Status konta" aside={<AccountStatusBadge isActive={isActive} />}>
      <p className="text-sm text-muted-foreground">
        {isActive
          ? "Po dezaktywacji użytkownik nie zaloguje się do systemu. Jego zgłoszenia pozostaną w bazie."
          : "Użytkownik nie może się zalogować. Po aktywacji użyje dotychczasowego hasła."}
      </p>
      {!isActive ? (
        <Button variant="outline" className="max-md:h-10" onClick={() => setActive(true)}>
          Aktywuj konto
        </Button>
      ) : deactivationLock ? (
        <>
          <Button variant="outline" className="max-md:h-10" disabled>
            Dezaktywuj konto
          </Button>
          <p className="text-xs text-muted-foreground">{deactivationLock}</p>
        </>
      ) : (
        <ConfirmDialog
          trigger={
            <Button variant="outline" className={`max-md:h-10 ${dangerButton}`}>
              Dezaktywuj konto
            </Button>
          }
          title={`Dezaktywować konto ${name}?`}
          description="Użytkownik nie będzie mógł się zalogować. Jego zgłoszenia pozostaną w systemie."
          confirmLabel="Dezaktywuj konto"
          confirmVariant="outline"
          confirmClassName={dangerButton}
          onConfirm={() => setActive(false)}
        />
      )}
    </SectionCard>
  )
}
