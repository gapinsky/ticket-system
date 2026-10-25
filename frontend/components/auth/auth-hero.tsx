import { Zap } from "lucide-react"

import { Logo } from "@/components/brand/logo"
import { roles } from "@/components/auth/roles"
import { TicketQueuePreview } from "@/components/auth/ticket-queue-preview"

/** Desktop brand panel (shown from `lg` up). */
export function AuthHeroPanel() {
  return (
    <aside className="relative hidden min-h-svh flex-col justify-between gap-10 overflow-hidden bg-indigo-600 p-12 text-white lg:flex xl:p-14">
      <div aria-hidden className="absolute size-96 -translate-1/2 top-[5%] left-[90%] animate-wander-a rounded-full bg-white/10" />
      <div aria-hidden className="absolute size-96 -translate-1/2 top-[95%] left-[10%] animate-wander-b rounded-full bg-white/10" />

      <Logo inverted className="relative" />

      <div className="relative flex flex-col gap-8">
        <div className="flex flex-col gap-5">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <Zap className="size-3 text-white" />
            Inteligentny system zgłoszeniowy
          </span>
          <h2 className="text-5xl leading-[1.1] font-bold tracking-tight xl:text-6xl">
            Zgłoszenia
            <br />
            pod kontrolą.
          </h2>
          <p className="max-w-md text-lg leading-snug text-white/80">
            Zgłoś problem, śledź jego status i sprawdź, co zrobił agent —
            wszystko w jednym miejscu.
          </p>
        </div>
        <TicketQueuePreview className="max-w-xl" />
      </div>

      <ul className="relative grid grid-cols-3 gap-6">
        {roles.map(({ name, description, icon: Icon }) => (
          <li key={name} className="flex flex-col gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-white/15">
              <Icon className="size-4 text-white" />
            </span>
            <span className="text-sm font-semibold">{name}</span>
            <span className="text-xs leading-snug text-white/70">{description}</span>
          </li>
        ))}
      </ul>
    </aside>
  )
}

/** Compact brand banner (shown below `lg`). */
export function AuthHeroBanner() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-indigo-600 p-5 text-white sm:p-6 lg:hidden">
      <div aria-hidden className="absolute size-44 -translate-1/2 top-[5%] left-[90%] animate-wander-a rounded-full bg-white/10" />
      <div aria-hidden className="absolute size-44 -translate-1/2 top-[5%] left-[90%] animate-wander-a rounded-full bg-white/10" />
      <div className="relative flex flex-col gap-3">
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          Zgłoszenia pod kontrolą.
        </h2>
        <p className="text-sm text-white/80">
          Zgłoś problem, śledź status i sprawdź, co zrobił agent.
        </p>
        <ul className="flex flex-wrap gap-2">
          {roles.map(({ name, icon: Icon }) => (
            <li
              key={name}
              className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs"
            >
              <Icon className="size-3 text-white" />
              {name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
