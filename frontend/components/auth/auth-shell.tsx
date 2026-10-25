import { AuthHeroBanner, AuthHeroPanel } from "@/components/auth/auth-hero"
import { Logo } from "@/components/brand/logo"

/** Split-screen auth layout: brand panel on desktop, banner + form on mobile. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh bg-white lg:grid-cols-2">
      <AuthHeroPanel />
      <main className="flex flex-col gap-6 p-4 sm:p-8 lg:items-center lg:justify-center lg:p-12">
        <Logo className="lg:hidden" />
        <AuthHeroBanner />
        <div className="w-full max-w-md lg:max-w-sm">{children}</div>
      </main>
    </div>
  )
}
