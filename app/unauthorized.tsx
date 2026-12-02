import Link from "next/link"
import { LogIn } from "lucide-react"

import { ErrorPage } from "@/components/error/error-page"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "cn"

export default function Unauthorized() {
  return (
    <ErrorPage
      code="401"
      icon={LogIn}
      title="Wymagane logowanie"
      description="Zaloguj się, aby zobaczyć tę stronę."
      actions={
        <Link
          href="/login"
          className={cn(buttonVariants({ size: "lg" }), "h-10 w-full px-4 sm:w-auto")}
        >
          Zaloguj się
        </Link>
      }
    />
  )
}
