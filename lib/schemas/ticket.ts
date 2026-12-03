import { z } from "zod"

import { ticketPriorities } from "@/lib/tickets/priority"

// The limits mirror the constraints of the `tickets` table.
export const TITLE_MAX = 255
export const DESCRIPTION_MAX = 3000

export const newTicketSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Podaj tytuł zgłoszenia.")
    .max(TITLE_MAX, `Maksymalnie ${TITLE_MAX} znaków.`),
  categoryId: z.uuid("Wybierz kategorię."),
  priority: z.enum(ticketPriorities, "Wybierz priorytet."),
  description: z
    .string()
    .trim()
    .min(1, "Opisz problem.")
    .max(DESCRIPTION_MAX, `Maksymalnie ${DESCRIPTION_MAX} znaków.`),
})

export type NewTicket = z.infer<typeof newTicketSchema>

// The only moves: sent -> in progress -> closed (F11).
export const ticketStatusChangeSchema = z.object({ status: z.enum(["IN_PROGRESS", "CLOSED"]) })

export type TicketStatusChange = z.infer<typeof ticketStatusChangeSchema>["status"]

// EDIT LOCK (ch. 15.4): the editor holds a random token and renews it while the form is in use.
export const LOCK_RENEW_MS = 30_000
export const LOCK_MINUTES = 5

export const lockTokenSchema = z.object({ token: z.uuid() })

export const editTicketSchema = newTicketSchema.extend({ lockToken: z.uuid() })

export type EditTicket = z.infer<typeof editTicketSchema>
