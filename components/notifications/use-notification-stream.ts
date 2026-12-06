"use client"

import { useEffect, useEffectEvent } from "react"

// How long to wait before trying again after the browser gave up on its own (e.g. the server answered 401).
const REOPEN_MS = 30_000

// Listens to /api/events while the tab is visible. A hidden tab closes the connection (browsers
// limit how many one site may keep); the first message after opening shows what it missed.
export function useNotificationStream(onMessage: (signature: string) => void) {
  const handle = useEffectEvent(onMessage)

  useEffect(() => {
    let source: EventSource | undefined
    let reopen: ReturnType<typeof setTimeout> | undefined

    function close() {
      clearTimeout(reopen)
      source?.close()
      source = undefined
    }

    function open() {
      close()
      if (document.visibilityState !== "visible") return
      const opened = new EventSource("/api/events")
      source = opened
      opened.onmessage = (event) => handle(event.data)
      opened.onerror = () => {
        // While it is only CONNECTING, the browser retries by itself.
        if (opened.readyState === EventSource.CLOSED) reopen = setTimeout(open, REOPEN_MS)
      }
    }

    open()
    document.addEventListener("visibilitychange", open)
    return () => {
      document.removeEventListener("visibilitychange", open)
      close()
    }
  }, [])
}
