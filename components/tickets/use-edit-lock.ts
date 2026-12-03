"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { sendJson } from "@/lib/api-client"
import { LOCK_MINUTES, LOCK_RENEW_MS } from "@/lib/schemas/ticket"

export type EditLock = {
  state: "acquiring" | "held" | "lost"
  message?: string
  // Renews the lock right before saving. Gives the token, or null when editing is over.
  confirm: () => Promise<string | null>
}

const IDLE_LIMIT_MS = LOCK_MINUTES * 60_000

// Holds the edit lock of a ticket while the component is on the screen. It is renewed every 30 s,
// but only while somebody uses the form: a forgotten tab lets the lock expire (and the session too).
export function useEditLock(ticketId: string): EditLock {
  const url = `/api/tickets/${ticketId}/lock`
  const token = useRef<string | null>(null)
  const [state, setState] = useState<EditLock["state"]>("acquiring")
  const [message, setMessage] = useState<string>()

  const lose = useCallback((reason: string) => {
    token.current = null
    setMessage(reason)
    setState("lost")
  }, [])

  const confirm = useCallback(async () => {
    const current = token.current
    if (!current) return null
    const result = await sendJson("PUT", url, { token: current })
    if (result.ok) return current
    // A network failure is not the end: the next attempt may succeed.
    if (result.error.code !== "INTERNAL") lose(result.error.message)
    return null
  }, [url, lose])

  useEffect(() => {
    let gone = false
    let lastActivity = Date.now()
    let lastRenewal = Date.now()

    const release = (held: string) =>
      void fetch(url, {
        method: "DELETE",
        // Survives closing the tab.
        keepalive: true,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: held }),
      }).catch(() => {})

    const acquire = async () => {
      const result = await sendJson<{ token: string }>("POST", url)
      if (!result.ok) {
        if (!gone) lose(result.error.message)
      } else if (gone) {
        release(result.data.token)
      } else {
        token.current = result.data.token
        setState("held")
      }
    }
    // In development React mounts twice in a row; the delay lets the first mount cancel its request,
    // so that two requests never race for the lock.
    const start = setTimeout(acquire, 0)

    const renew = () => {
      lastRenewal = Date.now()
      void confirm()
    }
    const onActivity = () => {
      lastActivity = Date.now()
      // Back after a long break: do not wait for the timer.
      if (Date.now() - lastRenewal > IDLE_LIMIT_MS - LOCK_RENEW_MS) renew()
    }
    const timer = setInterval(() => {
      if (Date.now() - lastActivity < IDLE_LIMIT_MS) renew()
    }, LOCK_RENEW_MS)
    const leave = () => {
      if (token.current) release(token.current)
    }

    window.addEventListener("keydown", onActivity)
    window.addEventListener("pointerdown", onActivity)
    window.addEventListener("pagehide", leave)
    return () => {
      gone = true
      clearTimeout(start)
      clearInterval(timer)
      window.removeEventListener("keydown", onActivity)
      window.removeEventListener("pointerdown", onActivity)
      window.removeEventListener("pagehide", leave)
      leave()
      token.current = null
    }
  }, [url, confirm, lose])

  return { state, message, confirm }
}
