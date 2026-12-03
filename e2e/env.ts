// SETTINGS OF THE END-TO-END TESTS
// Everything runs on a throwaway database and its own port: the local database and `npm run dev` stay untouched.
import { randomBytes } from "node:crypto"

export const DB_CONTAINER = "ticket-e2e-db"
const DB_PORT = 55434

export const PORT = 3100
export const BASE_URL = `http://localhost:${PORT}`

// Test values, they exist only in the throwaway database.
export const ADMIN = {
  email: "admin@e2e.test",
  password: "E2e-Haslo-123",
  firstName: "Adam",
  lastName: "Testowy",
}
export const NEW_PASSWORD = "E2e-Pracownik-456"

export const serverEnv = {
  DATABASE_URL: `postgresql://postgres:e2e@127.0.0.1:${DB_PORT}/ticket_e2e`,
  BETTER_AUTH_URL: BASE_URL,
  BETTER_AUTH_SECRET: randomBytes(32).toString("base64"),
  ADMIN_EMAIL: ADMIN.email,
  ADMIN_PASSWORD: ADMIN.password,
  ADMIN_FIRST_NAME: ADMIN.firstName,
  ADMIN_LAST_NAME: ADMIN.lastName,
}

export const dockerRunArgs = [
  "run", "-d", "--name", DB_CONTAINER, "--tmpfs", "/var/lib/postgresql",
  "-p", `127.0.0.1:${DB_PORT}:5432`,
  "-e", "POSTGRES_PASSWORD=e2e", "-e", "POSTGRES_DB=ticket_e2e",
  "postgres:18-alpine",
]
