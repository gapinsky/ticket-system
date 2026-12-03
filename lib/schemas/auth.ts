import { z } from "zod"

// The e-mail is the login, so signing in and creating an account normalize it the same way.
export const emailSchema = z
  .string()
  .trim()
  .min(1, "Podaj adres e-mail")
  .max(254, "Adres e-mail jest za długi")
  .toLowerCase()
  .pipe(z.email("Podaj poprawny adres e-mail"))

// The same schema runs in the login form and on the server.
// It checks only the shape of the data. The password rules (length, uppercase letter, digit)
// belong to creating an account and changing a password, not to signing in.
export const loginSchema = z.object({
  email: emailSchema,
  // Not trimmed: spaces can be part of a password. The limit keeps absurdly long input away from the hash.
  password: z.string().min(1, "Podaj hasło").max(128, "Hasło jest za długie"),
})

export type LoginInput = z.infer<typeof loginSchema>
