import { Search } from "lucide-react"

import { ErrorPage } from "@/components/error/error-page"

export default function NotFound() {
  return (
    <ErrorPage
      code="404"
      icon={Search}
      title="Nie znaleziono strony"
      description="Strona nie istnieje albo zgłoszenie zostało usunięte."
    />
  )
}
