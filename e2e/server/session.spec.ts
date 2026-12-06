import { expect, test } from "@playwright/test"

import { sql } from "../db"
import { NEW_PASSWORD } from "../env"
import { closeEveryone } from "../helpers"
import { accountData, createAccount, login, mainAdmin, signedIn, visitor, type Person } from "./api"

test.afterEach(closeEveryone)

// F01–F03 and the session rules of ch. 15.3.

// A request that does not count as activity, so asking does not change the session.
const alive = async (person: Person) => (await person.get("/api/notifications")).status()

const expiresAt = (userId: string) =>
  Number(sql(`select extract(epoch from expires_at) from sessions where user_id = '${userId}'`))

test("nowe logowanie unieważnia poprzednią sesję", async ({ browser }) => {
  const user = await createAccount(await mainAdmin(browser), "USER")
  const first = await signedIn(browser, user.email)
  expect(await alive(first)).toBe(200)

  const second = await signedIn(browser, user.email)
  expect(await alive(second)).toBe(200)
  expect(await alive(first)).toBe(401)
})

test("30 minut bezczynności kończy sesję, a żądania w tle jej nie przedłużają", async ({ browser }) => {
  const user = await createAccount(await mainAdmin(browser), "USER")
  const person = await signedIn(browser, user.email)
  const inTenMinutes = () =>
    sql(`update sessions set expires_at = now() + interval '10 minutes' where user_id = '${user.id}'`)

  await test.step("limit bezczynności wynosi 30 minut", async () => {
    const left = expiresAt(user.id) - Date.now() / 1000
    expect(left).toBeGreaterThan(29 * 60)
    expect(left).toBeLessThanOrEqual(30 * 60 + 5)
  })

  await test.step("pobranie powiadomień nie przedłuża sesji", async () => {
    inTenMinutes()
    const before = expiresAt(user.id)
    expect(await alive(person)).toBe(200)
    expect(expiresAt(user.id)).toBe(before)
  })

  await test.step("działanie użytkownika przedłuża sesję", async () => {
    expect((await person.get("/moje-zgloszenia")).status()).toBe(200)
    expect(expiresAt(user.id)).toBeGreaterThan(Date.now() / 1000 + 29 * 60)
  })

  await test.step("po upływie czasu sesja nie działa", async () => {
    sql(`update sessions set expires_at = now() - interval '1 second' where user_id = '${user.id}'`)
    expect(await alive(person)).toBe(401)
  })
})

test("sesja kończy się po 12 godzinach mimo aktywności", async ({ browser }) => {
  const user = await createAccount(await mainAdmin(browser), "USER")
  const person = await signedIn(browser, user.email)
  sql(`update sessions set created_at = now() - interval '12 hours 1 minute' where user_id = '${user.id}'`)
  expect(await alive(person)).toBe(401)
})

test("dezaktywacja, zmiana hasła i zmiana roli unieważniają sesję", async ({ browser }) => {
  const admin = await mainAdmin(browser)

  await test.step("dezaktywacja", async () => {
    const user = await createAccount(admin, "USER")
    const person = await signedIn(browser, user.email)
    const response = await admin.put(`/api/users/${user.id}/status`, { data: { isActive: false } })
    expect(response.status()).toBe(204)
    expect(await alive(person)).toBe(401)
    expect((await login(await visitor(browser), user.email, NEW_PASSWORD)).status()).toBe(401)
  })

  await test.step("nowe hasło nadane przez administratora", async () => {
    const user = await createAccount(admin, "USER")
    const person = await signedIn(browser, user.email)
    const password = `${NEW_PASSWORD}-nowe`
    const response = await admin.put(`/api/users/${user.id}/password`, {
      data: { password, passwordRepeat: password },
    })
    expect(response.status()).toBe(204)
    expect(await alive(person)).toBe(401)
    expect((await login(await visitor(browser), user.email, NEW_PASSWORD)).status()).toBe(401)
    expect((await login(await visitor(browser), user.email, password)).status()).toBe(200)
  })

  await test.step("zmiana roli", async () => {
    const user = await createAccount(admin, "USER")
    const person = await signedIn(browser, user.email)
    const response = await admin.patch(`/api/users/${user.id}`, { data: accountData(user.email, "ADMIN") })
    expect(response.status()).toBe(204)
    expect(await alive(person)).toBe(401)
  })
})

// Ch. 22, security.
test("hasła jako skrót, brak rejestracji, brak żądań z obcej strony", async ({ browser }) => {
  const admin = await mainAdmin(browser)
  const user = await createAccount(admin, "USER")
  const hash = sql(`select password from accounts where user_id = '${user.id}'`)
  expect(hash).toMatch(/^\$argon2id\$/)
  expect(hash).not.toContain(NEW_PASSWORD)

  const stranger = await visitor(browser)
  const signUp = await stranger.post("/api/auth/sign-up/email", {
    data: { email: "obcy@e2e.test", password: NEW_PASSWORD, name: "Obcy" },
  })
  expect(signUp.ok()).toBe(false)
  expect(sql("select count(*) from users where email = 'obcy@e2e.test'")).toBe("0")
  for (const path of ["/api/notifications", "/api/events"]) {
    expect((await stranger.get(path)).status()).toBe(401)
  }

  const employee = await signedIn(browser, user.email)
  expect((await employee.get("/admin/zgloszenia")).status()).toBe(403)
  const foreign = await admin.put(`/api/users/${user.id}/status`, {
    data: { isActive: false },
    headers: { origin: "http://evil.test" },
  })
  expect(foreign.status()).toBe(403)
})
