"use client"

import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"

export function BackButton({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="h-10 w-full bg-white px-4 sm:w-auto"
      onClick={() => router.back()}
    >
      {children}
    </Button>
  )
}
