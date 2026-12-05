import { z } from "zod"

// The limit mirrors the constraints of `departments` and `positions`.
export const COMPANY_NAME_MAX = 150

export const companyEntrySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Podaj nazwę.")
    .max(COMPANY_NAME_MAX, `Maksymalnie ${COMPANY_NAME_MAX} znaków.`),
})

export type CompanyEntryInput = z.infer<typeof companyEntrySchema>
