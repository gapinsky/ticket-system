"use client"

import { useState } from "react"
import { cn } from "cn"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

// "Are you sure?" before an action: a dialog on a computer, a sheet at the bottom on a phone.
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  confirmVariant = "default",
  confirmClassName,
  onConfirm,
}: {
  trigger: React.ReactElement
  title: string
  description: string
  confirmLabel: string
  confirmVariant?: React.ComponentProps<typeof Button>["variant"]
  confirmClassName?: string
  onConfirm: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  async function confirm() {
    setPending(true)
    await onConfirm()
    setPending(false)
    setOpen(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent className="max-md:top-auto max-md:bottom-0 max-md:max-w-full! max-md:translate-y-0 max-md:rounded-b-none md:max-w-md!">
        <div className="flex flex-col gap-1.5">
          <AlertDialogTitle className="font-semibold">{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </div>
        <div className="flex flex-col gap-2 md:flex-row-reverse">
          <Button
            variant={confirmVariant}
            onClick={confirm}
            disabled={pending}
            className={cn("max-md:h-10", confirmClassName)}
          >
            {confirmLabel}
          </Button>
          <AlertDialogCancel className="max-md:h-10" disabled={pending}>
            Anuluj
          </AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
