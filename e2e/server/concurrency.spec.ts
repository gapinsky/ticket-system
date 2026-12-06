import { expect, test, type Browser } from "@playwright/test"

import { sql } from "../db"
import { closeEveryone } from "../helpers"
import { createAccount, createTicket, mainAdmin, setStatus, signedIn, sorted, ticketData } from "./api"

test.afterEach(closeEveryone)

// F11–F13 and ch. 15.4. Every race is repeated, because one lucky order proves little.
const ROUNDS = 5

async function team(browser: Browser) {
  const main = await mainAdmin(browser)
  const [author, first, second] = [
    await createAccount(main, "USER"),
    await createAccount(main, "ADMIN"),
    await createAccount(main, "ADMIN"),
  ]
  return {
    main,
    employee: await signedIn(browser, author.email),
    first: { ...first, api: await signedIn(browser, first.email) },
    second: { ...second, api: await signedIn(browser, second.email) },
  }
}

const events = (ticketId: string, type: string) =>
  Number(sql(`select count(*) from ticket_history where ticket_id = '${ticketId}' and event_type = '${type}'`))

test("dozwolone są tylko przejścia Wysłane → W trakcie → Zamknięte", async ({ browser }) => {
  const { employee, first, second } = await team(browser)
  const ticket = await createTicket(employee)

  expect((await setStatus(first.api, ticket, "CLOSED")).status()).toBe(409)
  expect((await setStatus(employee, ticket, "IN_PROGRESS")).status()).toBe(403)
  expect((await setStatus(first.api, ticket, "IN_PROGRESS")).status()).toBe(204)
  expect((await setStatus(first.api, ticket, "IN_PROGRESS")).status()).toBe(409)
  expect((await setStatus(second.api, ticket, "CLOSED")).status()).toBe(403)
  expect((await setStatus(first.api, ticket, "CLOSED")).status()).toBe(204)
  expect((await setStatus(first.api, ticket, "CLOSED")).status()).toBe(409)
})

test("z dwóch równoczesnych zmian statusu udaje się jedna", async ({ browser }) => {
  const { employee, first, second } = await team(browser)

  for (let round = 0; round < ROUNDS; round++) {
    const ticket = await createTicket(employee)
    const starts = await Promise.all([
      setStatus(first.api, ticket, "IN_PROGRESS"),
      setStatus(second.api, ticket, "IN_PROGRESS"),
    ])
    expect(sorted(starts.map((r) => r.status()))).toEqual([204, 409])
    expect(events(ticket, "STARTED")).toBe(1)

    const owner = starts[0].ok() ? first.api : second.api
    const closes = await Promise.all([setStatus(owner, ticket, "CLOSED"), setStatus(owner, ticket, "CLOSED")])
    expect(sorted(closes.map((r) => r.status()))).toEqual([204, 409])
    expect(events(ticket, "CLOSED")).toBe(1)
  }
})

test("rozpoczęcie ściga się z edycją i usunięciem przez autora", async ({ browser }) => {
  const { employee, first } = await team(browser)

  for (let round = 0; round < ROUNDS; round++) {
    const edited = await createTicket(employee)
    const [lock, start] = await Promise.all([
      employee.post(`/api/tickets/${edited}/lock`),
      setStatus(first.api, edited, "IN_PROGRESS"),
    ])
    // Either the author edits or the administrator works on it, never both.
    expect([lock.status() === 201, start.status() === 204].filter(Boolean)).toHaveLength(1)
    expect([lock.status(), start.status()]).toContain(409)

    const removed = await createTicket(employee)
    const [removal, other] = await Promise.all([
      employee.delete(`/api/tickets/${removed}`),
      setStatus(first.api, removed, "IN_PROGRESS"),
    ])
    expect([removal.status() === 204, other.status() === 204].filter(Boolean)).toHaveLength(1)
  }
})

test("nie powstaje nieaktywny administrator z otwartym zgłoszeniem", async ({ browser }) => {
  const { main, employee } = await team(browser)

  for (let round = 0; round < ROUNDS; round++) {
    const account = await createAccount(main, "ADMIN")
    const admin = await signedIn(browser, account.email)
    const ticket = await createTicket(employee)
    const [start, deactivation] = await Promise.all([
      setStatus(admin, ticket, "IN_PROGRESS"),
      main.put(`/api/users/${account.id}/status`, { data: { isActive: false } }),
    ])
    expect([start.status() === 204, deactivation.status() === 204].filter(Boolean)).toHaveLength(1)
  }
  expect(
    sql(`select count(*) from tickets t join users u on u.id = t.assignee_id
         where not u.is_active and t.completed_at is null and t.deleted_at is null`),
  ).toBe("0")
})

test("dwóch administratorów nie dezaktywuje się nawzajem", async ({ browser }) => {
  const { first, second } = await team(browser)
  const results = await Promise.all([
    first.api.put(`/api/users/${second.id}/status`, { data: { isActive: false } }),
    second.api.put(`/api/users/${first.id}/status`, { data: { isActive: false } }),
  ])
  expect(results.filter((r) => r.status() === 204)).toHaveLength(1)
  expect(sql(`select count(*) from users where id in ('${first.id}', '${second.id}') and is_active`)).toBe("1")
})

test("pracownik nie ma dostępu do cudzego zgłoszenia", async ({ browser }) => {
  const { main, employee } = await team(browser)
  const ticket = await createTicket(employee)
  const other = await signedIn(browser, (await createAccount(main, "USER")).email)

  expect((await other.get(`/zgloszenie/${ticket}`)).status()).toBe(403)
  expect((await other.get(`/zgloszenie/${ticket}/edycja`)).status()).toBe(403)
  expect((await other.patch(`/api/tickets/${ticket}`, { data: { ...ticketData(), lockToken: crypto.randomUUID() } })).status()).toBe(403)
  expect((await other.delete(`/api/tickets/${ticket}`)).status()).toBe(403)
  expect((await other.post(`/api/tickets/${ticket}/lock`)).status()).toBe(403)
})
