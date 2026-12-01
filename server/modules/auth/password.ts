import { hash, verify } from "@node-rs/argon2"

// We store passwords only as an Argon2id hash (the database checks the $argon2id$ prefix).
// The seed uses the same pair of functions, and later BetterAuth does too (`hash` and `verify` options).
const options = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const

export function hashPassword(password: string): Promise<string> {
  return hash(password, options)
}

export function verifyPassword(hashed: string, password: string): Promise<boolean> {
  return verify(hashed, password)
}

export const PASSWORD_RULE = /^(?=.*\p{Lu})(?=.*\d)(?=.*[^\p{L}\d]).{8,}$/u
