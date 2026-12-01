import { Lock } from "lucide-react"

import { ErrorPage } from "@/components/error/error-page"

export default function Forbidden() {
  return (
    <ErrorPage
      code="403"
      icon={Lock}
      title="Brak dostępu"
      description="Nie masz uprawnień do tej strony albo to zgłoszenie nie należy do Ciebie."
    />
  )
}
