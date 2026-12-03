import { z } from "zod"

import { ticketPriorities } from "@/lib/tickets/priority"
import { ticketStatuses } from "@/lib/tickets/status"

// Filters of the administrator's ticket list. They live in the URL, so every view can be linked and reloaded.
// Anything invalid falls back to "no filter" instead of failing the page.
export const adminTicketFiltersSchema = z.object({
  widok: z.enum(["aktywne", "archiwum"]).catch("aktywne"),
  q: z.string().trim().max(100).catch(""),
  status: z.enum(ticketStatuses).optional().catch(undefined),
  kategoria: z.uuid().optional().catch(undefined),
  priorytet: z.enum(ticketPriorities).optional().catch(undefined),
})

export type AdminTicketFilters = z.infer<typeof adminTicketFiltersSchema>

// Names of the filter parameters that the "clear filters" button resets (the tab stays).
export const filterParamNames = ["q", "status", "kategoria", "priorytet"] as const
