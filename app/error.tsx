"use client"

import { useEffect } from "react"
import { TriangleAlert } from "lucide-react"

import { ErrorPage } from "@/components/error/error-page"
import { BackButton } from "@/components/error/back-button"
import { Button } from "@/components/ui/button"

export default function Error({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <ErrorPage
      code="500"
      icon={TriangleAlert}
      title="Coś poszło nie tak"
      description="Wystąpił nieoczekiwany błąd. Spróbuj ponownie za chwilę."
      actions={
        <>
          <Button size="lg" className="h-10 w-full px-4 sm:w-auto" onClick={() => retry()}>
            Spróbuj ponownie
          </Button>
          <BackButton>Wstecz</BackButton>
        </>
      }
    />
  )
}
