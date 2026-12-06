import { expect, test } from "@playwright/test"

import { ADMIN, NEW_PASSWORD } from "./env"
import { closeEveryone, createEmployee, newPerson, reportTicket, signIn } from "./helpers"

test.afterEach(closeEveryone)

// F18: both sides learn about the other one's action without reloading the page.
test("powiadomienia przychodzą na żywo i można je odczytać", async ({ browser }, testInfo) => {
  const run = `${testInfo.project.name}-${Date.now()}`
  const email = `powiadomienia.${run}@e2e.test`
  const title = `Nie działa skaner ${run}`
  const phone = testInfo.project.name === "phone"
  const admin = await newPerson(browser)
  const employee = await newPerson(browser)
  // The bell: a button with a list on a computer, a link to the page on a phone.
  const bell = (page: typeof admin) =>
    page.getByRole(phone ? "link" : "button", { name: /^Powiadomienia/ })

  await signIn(admin, ADMIN.email, ADMIN.password, "/admin/zgloszenia")
  await createEmployee(admin, email, NEW_PASSWORD)
  await signIn(employee, email, NEW_PASSWORD, "/moje-zgloszenia")
  await admin.goto("/admin/zgloszenia")

  // Marks the open page: it must still be the same document when the news arrives.
  await admin.evaluate(() => Object.assign(window, { notReloaded: true }))
  const ticketPath = await reportTicket(employee, title)

  await test.step("nowe zgłoszenie pojawia się u administratora", async () => {
    // Someone is at the screen; without that the list waits (see use-refresh-when-active.ts).
    await expect(async () => {
      await admin.mouse.move(Math.random() * 200, Math.random() * 200)
      await expect(admin.getByRole("link", { name: title })).toBeVisible({ timeout: 500 })
    }).toPass()
    await expect(bell(admin)).toHaveAccessibleName(/nieprzeczytan/)
    expect(await admin.evaluate(() => "notReloaded" in window)).toBe(true)
  })

  await test.step("administrator otwiera zgłoszenie z powiadomienia", async () => {
    await bell(admin).click()
    const item = phone ? admin.getByRole("link") : admin.getByRole("menuitem")
    await item.filter({ hasText: `od Piotr Próbny: ${title}` }).click()
    await expect(admin).toHaveURL(new RegExp(ticketPath.split("/").pop()!))
  })

  await test.step("pracownik dostaje powiadomienie o statusie", async () => {
    await employee.goto("/moje-zgloszenia")
    await admin.locator("label").filter({ hasText: "W trakcie" }).click()
    await admin.getByRole("button", { name: "Zapisz status" }).click()
    await expect(bell(employee)).toHaveAccessibleName("Powiadomienia: 1 nieprzeczytane")
  })

  await test.step("oznaczenie wszystkich jako przeczytane zostaje po odświeżeniu", async () => {
    await bell(employee).click()
    await expect(employee.getByText("zmieniło status: Wysłane → W trakcie")).toBeVisible()
    await employee.getByText("Oznacz wszystkie jako przeczytane").click()
    await expect(employee.getByText("Oznacz wszystkie jako przeczytane")).toBeHidden()
    await employee.reload()
    await expect(bell(employee)).toHaveAccessibleName("Powiadomienia")
  })

  await test.step("wylogowany nie dostaje listy ani zdarzeń", async () => {
    const stranger = await newPerson(browser)
    expect((await stranger.request.get("/api/notifications")).status()).toBe(401)
    expect((await stranger.request.get("/api/events")).status()).toBe(401)
  })
})
