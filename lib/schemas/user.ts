import { z } from "zod"

import { emailSchema } from "@/lib/schemas/auth"
import { newPasswordFields, passwordMismatch, passwordsMatch } from "@/lib/schemas/password"

// The limits mirror the constraints of the `users` table.
const requiredName = (missing: string) =>
  z.string().trim().min(1, missing).max(100, "Maksymalnie 100 znaków")

// An empty field means "no value". Accepts its own output, so the form and the API share the schema.
const optional = (value: z.ZodString | z.ZodUUID) =>
  z
    .string()
    .trim()
    .nullable()
    .transform((v) => v || null)
    .pipe(value.nullable())

// PHONE: DIGITS, SPACES BETWEEN THEM AND AN OPTIONAL LEADING +
const PHONE_RULE = /^\+? ?\d(?: *\d){4,}$/
const OFFICE_NUMBER_RULE = /^\d+$/

// What can be typed into these fields at all.
export const keepPhoneChars = (value: string) => value.replace(/[^\d +]|(?!^)\+/g, "")
export const keepDigits = (value: string) => value.replace(/\D/g, "")

export const accountDataSchema = z.object({
  firstName: requiredName("Podaj imię"),
  lastName: requiredName("Podaj nazwisko"),
  email: emailSchema,
  phone: optional(
    z
      .string()
      .max(20, "Maksymalnie 20 znaków")
      .regex(PHONE_RULE, "Podaj numer telefonu: co najmniej 5 cyfr"),
  ),
  officeNumber: optional(
    z.string().max(20, "Maksymalnie 20 cyfr").regex(OFFICE_NUMBER_RULE, "Tylko cyfry"),
  ),
  positionId: optional(z.uuid("Wybierz stanowisko z listy")),
  departmentId: optional(z.uuid("Wybierz dział z listy")),
  role: z.enum(["USER", "ADMIN"]),
})

export const newAccountSchema = accountDataSchema
  .extend(newPasswordFields)
  .refine(passwordsMatch, passwordMismatch)

export const accountStatusSchema = z.object({ isActive: z.boolean() })

export type AccountDataInput = z.input<typeof accountDataSchema>
export type AccountData = z.output<typeof accountDataSchema>
export type NewAccountInput = z.input<typeof newAccountSchema>
export type NewAccount = z.output<typeof newAccountSchema>
