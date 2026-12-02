import "server-only"
import { betterAuth, BASE_ERROR_CODES } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { nextCookies } from "better-auth/next-js"
import { db } from "@/server/db"
import { hashPassword, verifyPassword } from "@/server/modules/auth/password"

// Wrong password, unknown e-mail and a deactivated account all look the same from the outside,
// down to the order of the keys in the JSON body.
function invalidCredentials() {
  return new APIError("UNAUTHORIZED", {
    message: BASE_ERROR_CODES.INVALID_EMAIL_OR_PASSWORD.message,
    code: BASE_ERROR_CODES.INVALID_EMAIL_OR_PASSWORD.code,
  })
}

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  // The database generates ids (uuidv7()).
  advanced: { database: { generateId: false } },
  emailAndPassword: {
    enabled: true,
    // No self-registration: accounts are created by an administrator.
    disableSignUp: true,
    maxPasswordLength: 128,
    password: {
      hash: hashPassword,
      verify: ({ hash, password }) => verifyPassword(hash, password),
    },
  },
  user: {
    additionalFields: {
      firstName: { type: "string", required: true, input: false },
      lastName: { type: "string", required: true, input: false },
      role: { type: "string", required: true, input: false, defaultValue: "USER" },
      isActive: { type: "boolean", required: true, input: false, defaultValue: true },
    },
  },
  // 30 minutes of inactivity: every request extends the session, at most once a minute.
  // The absolute 12 h limit is checked in getSession (server/modules/auth/session.ts).
  session: { expiresIn: 30 * 60, updateAge: 60 },
  disabledPaths: ["/sign-up/email", "/update-user"],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email") return
      const email = (ctx.body as { email?: unknown } | undefined)?.email
      if (typeof email !== "string") return
      const user = await db.user.findUnique({
        where: { email: email.trim().toLowerCase() },
        select: { isActive: true },
      })
      if (user && !user.isActive) throw invalidCredentials()
    }),
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const user = await db.user.findUnique({
            where: { id: session.userId },
            select: { isActive: true },
          })
          if (!user?.isActive) throw invalidCredentials()
          // One session per user: a new sign-in replaces the old one.
          await db.session.deleteMany({ where: { userId: session.userId } })
        },
      },
    },
  },
  plugins: [nextCookies()],
})
