import Link from "next/link"
import type { LucideIcon } from "lucide-react"

import { BackButton } from "@/components/error/back-button"
import { Logo } from "@/components/brand/logo"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "cn"

export function ErrorPage({
  code,
  title,
  description,
  icon: Icon,
  actions,
}: {
  code: string
  title: string
  description: string
  icon: LucideIcon
  actions?: React.ReactNode
}) {
  return (
    <div className="flex min-h-svh flex-col bg-slate-50 p-4 sm:p-8 lg:px-12">
      <Link href="/" className="w-fit">
        <Logo />
      </Link>
      <main className="flex flex-1 items-center justify-center py-10">
        <div className="flex w-full max-w-md flex-col items-center gap-3 text-center">
          <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-indigo-100 sm:size-16">
            <Icon className="size-6 text-indigo-600 sm:size-7" />
          </span>
          <p
            aria-hidden
            className="text-7xl leading-none font-extrabold tracking-tight text-indigo-600 sm:text-8xl"
          >
            {code}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            <span className="sr-only">{code}: </span>
            {title}
          </h1>
          <p className="max-w-sm text-sm text-balance text-muted-foreground sm:text-base">
            {description}
          </p>
          <div className="mt-4 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            {actions ?? (
              <>
                <Link
                  href="/"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-10 w-full px-4 sm:w-auto"
                  )}
                >
                  Wróć do moich zgłoszeń
                </Link>
                <BackButton>Wstecz</BackButton>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
