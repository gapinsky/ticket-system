import { z } from "zod"

// Rules for a NEW password (mockup A.21). Signing in does not check them.
export const PASSWORD_RULE = /^(?=.*\p{Lu})(?=.*\d)(?=.*[^\p{L}\d]).{8,}$/u

export const PASSWORD_HINT = "Minimum 8 znaków, wielka litera, cyfra i znak specjalny."

export const newPasswordFields = {
  password: z
    .string()
    .min(1, "Podaj hasło")
    .max(128, "Hasło jest za długie")
    .regex(PASSWORD_RULE, PASSWORD_HINT),
  passwordRepeat: z.string().min(1, "Powtórz hasło"),
}

export const passwordsMatch = (v: { password: string; passwordRepeat: string }) =>
  v.password === v.passwordRepeat

export const passwordMismatch = { path: ["passwordRepeat"], message: "Hasła nie są takie same" }

export const newPasswordSchema = z.object(newPasswordFields).refine(passwordsMatch, passwordMismatch)

export type NewPasswordInput = z.infer<typeof newPasswordSchema>
