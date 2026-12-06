"use client"

import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef } from "react"

const ACTIVE_MS = 60_000
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "scroll", "focus"]

// Loading a page again extends the session, so it happens only while someone is using it.
// Otherwise it waits for the next move, key or click.
export function useRefreshWhenActive() {
  const router = useRouter()
  const lastActivity = useRef(0)
  const waiting = useRef(false)

  useEffect(() => {
    lastActivity.current = Date.now()

    function onActivity() {
      lastActivity.current = Date.now()
      if (!waiting.current) return
      waiting.current = false
      router.refresh()
    }

    for (const name of ACTIVITY_EVENTS) window.addEventListener(name, onActivity, true)
    return () => {
      for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, onActivity, true)
    }
  }, [router])

  return useCallback(() => {
    const active = Date.now() - lastActivity.current < ACTIVE_MS
    if (active && document.visibilityState === "visible") router.refresh()
    else waiting.current = true
  }, [router])
}
