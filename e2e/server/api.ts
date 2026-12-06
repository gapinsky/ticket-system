// The server rules are checked straight through the API, without pages.
import { randomInt, randomUUID } from "node:crypto"

import { expect, type APIRequestContext, type Browser } from "@playwright/test"

import { sql } from "../db"
import { ADMIN, BASE_URL, NEW_PASSWORD } from "../env"

export type Person = APIRequestContext
export type Account = { id: string; email: string }

// A separate cookie jar and client address for every person (see newPerson in ../helpers.ts).
export async function visitor(browser: Browser, origin = BASE_URL): Promise<Person> {
  const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": address, origin } })
  return context.request
}

export function login(person: Person, email: string, password: string) {
  return person.post("/api/auth/sign-in/email", { data: { email, password } })
}

export async function signedIn(browser: Browser, email: string, password = NEW_PASSWORD) {
  const person = await visitor(browser)
  expect((await login(person, email, password)).status()).toBe(200)
  return person
}

export const mainAdmin = (browser: Browser) => signedIn(browser, ADMIN.email, ADMIN.password)

export function accountData(email: string, role: "USER" | "ADMIN") {
  return {
    firstName: "Jan",
    lastName: "Testowy",
    email,
    role,
    phone: "",
    officeNumber: "",
    positionId: null,
    departmentId: null,
  }
}

export async function createAccount(admin: Person, role: "USER" | "ADMIN"): Promise<Account> {
  const email = `${role.toLowerCase()}.${randomUUID()}@e2e.test`
  const response = await admin.post("/api/users", {
    data: { ...accountData(email, role), password: NEW_PASSWORD, passwordRepeat: NEW_PASSWORD },
  })
  expect(response.status()).toBe(201)
  return { id: (await response.json()).id, email }
}

export function ticketData(title = `Zgłoszenie ${randomUUID()}`) {
  const categoryId = sql("select id from categories order by name limit 1")
  return { title, categoryId, priority: "NORMAL", description: "Opis testowy." }
}

export async function createTicket(employee: Person): Promise<string> {
  const response = await employee.post("/api/tickets", { data: ticketData() })
  expect(response.status()).toBe(201)
  return (await response.json()).id
}

export const setStatus = (admin: Person, ticketId: string, status: "IN_PROGRESS" | "CLOSED") =>
  admin.patch(`/api/tickets/${ticketId}/status`, { data: { status } })

export const sorted = (statuses: number[]) => [...statuses].sort()
