// Starter data: categories, sample departments and positions, and the first administrator.
// Run with: npx prisma db seed. Safe to repeat, it does not change existing data.
//
// Required variables in .env: ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FIRST_NAME, ADMIN_LAST_NAME.
// Optionally a test employee (outside production only): SEED_EMPLOYEE_EMAIL, SEED_EMPLOYEE_PASSWORD.
// There are no passwords in the code or in the repository.
import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { z } from "zod"
import { PrismaClient, UserRole } from "../generated/prisma/client"
import { PASSWORD_RULE } from "../lib/schemas/password"
import { hashPassword } from "../server/modules/auth/password"

const email = z.string().trim().toLowerCase().pipe(z.email().max(254))
const password = z
  .string()
  .regex(PASSWORD_RULE, "min. 8 znaków, wielka litera, cyfra i znak specjalny")
const person = z.string().trim().min(1).max(100)

const env = z
  .object({
    DATABASE_URL: z.string().min(1),
    ADMIN_EMAIL: email,
    ADMIN_PASSWORD: password,
    ADMIN_FIRST_NAME: person,
    ADMIN_LAST_NAME: person,
    SEED_EMPLOYEE_EMAIL: email.optional(),
    SEED_EMPLOYEE_PASSWORD: password.optional(),
  })
  .safeParse(process.env)

if (!env.success) {
  console.error("Seed: niepoprawne lub brakujące zmienne w .env:")
  for (const issue of env.error.issues) {
    console.error(`  ${issue.path.join(".")}: ${issue.message}`)
  }
  process.exit(1)
}

const config = env.data
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: config.DATABASE_URL }),
})

const categories = [
  "Sprzęt",
  "Oprogramowanie",
  "Sieć",
  "Konta i dostęp",
  "Drukarki i urządzenia peryferyjne",
  "Inne",
]
const departments = ["IT", "Księgowość", "Kadry", "Sprzedaż", "Administracja"]
const positions = ["Inspektor", "Kierownik", "Pomoc administracyjna", "Dyrektor", "Wicedyrektor"]

type NewAccount = {
  email: string
  password: string
  firstName: string
  lastName: string
  role: UserRole
}

// User and password account in one transaction, the way the admin panel will do it.
async function createAccount(account: NewAccount): Promise<boolean> {
  const existing = await prisma.user.findUnique({ where: { email: account.email } })
  if (existing) return false

  const passwordHash = await hashPassword(account.password)
  await prisma.$transaction(async (e) => {
    const user = await e.user.create({
      data: {
        firstName: account.firstName,
        lastName: account.lastName,
        name: `${account.firstName} ${account.lastName}`,
        email: account.email,
        role: account.role,
      },
    })
    await e.account.create({
      data: { userId: user.id, accountId: user.id, password: passwordHash },
    })
  })
  return true
}

async function main() {
  // A deployment runs the seed on every start; it must not bring back what an administrator renamed or removed.
  if (process.env.SEED_ONLY_IF_EMPTY === "true" && (await prisma.user.count()) > 0) {
    console.log("Baza ma już konta, seed pominięty.")
    return
  }

  await prisma.category.createMany({
    data: categories.map((name) => ({ name })),
    skipDuplicates: true,
  })
  await prisma.department.createMany({
    data: departments.map((name) => ({ name })),
    skipDuplicates: true,
  })
  await prisma.position.createMany({
    data: positions.map((name) => ({ name })),
    skipDuplicates: true,
  })

  const adminCreated = await createAccount({
    email: config.ADMIN_EMAIL,
    password: config.ADMIN_PASSWORD,
    firstName: config.ADMIN_FIRST_NAME,
    lastName: config.ADMIN_LAST_NAME,
    role: UserRole.ADMIN,
  })
  console.log(
    adminCreated
      ? `Administrator utworzony: ${config.ADMIN_EMAIL}`
      : `Administrator już istnieje: ${config.ADMIN_EMAIL}`,
  )
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
