import { expect, test, type Page } from "@playwright/test"

import { sql } from "./db"
import { ADMIN, NEW_PASSWORD } from "./env"
import { closeEveryone, createEmployee, newPerson, reportTicket, signIn } from "./helpers"

test.afterEach(closeEveryone)

const WIDTH = 360

// Nothing may stick out to the side, also with long words that cannot break.
async function fits(page: Page, path: string) {
  await page.goto(path)
  await expect(page.getByRole("heading").first()).toBeVisible()
  await page.waitForLoadState("load")
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect.soft(width, path).toBeLessThanOrEqual(WIDTH)
}

// Ch. 22: a responsive layout from 360 px.
test("żaden widok nie wystaje poza ekran o szerokości 360 px", async ({ browser }, testInfo) => {
  const run = `${testInfo.project.name}-${Date.now()}`
  const email = `bardzo.dlugi.adres.pracownika.${run}@e2e.test`
  const title = `Niezwykledlugitytulbezspacjiktorymusisiezlamac${run}`
  const admin = await newPerson(browser)
  const employee = await newPerson(browser)
  const visitor = await newPerson(browser)
  await signIn(admin, ADMIN.email, ADMIN.password, "/admin/zgloszenia")
  await createEmployee(admin, email, NEW_PASSWORD)
  await signIn(employee, email, NEW_PASSWORD, "/moje-zgloszenia")
  const ticketPath = await reportTicket(employee, title)
  const userId = sql(`select id from users where email = '${email}'`)
  for (const page of [admin, employee, visitor]) await page.setViewportSize({ width: WIDTH, height: 740 })

  await fits(visitor, "/login")
  for (const path of ["/moje-zgloszenia", "/nowe-zgloszenie", ticketPath, `${ticketPath}/edycja`, "/powiadomienia"]) {
    await fits(employee, path)
  }
  for (const path of [
    "/admin/zgloszenia",
    `/admin${ticketPath}`,
    "/admin/konta",
    "/admin/konta/nowe",
    `/admin/konta/${userId}`,
    "/admin/firma",
    "/admin/powiadomienia",
  ]) {
    await fits(admin, path)
  }
  await fits(employee, "/admin/zgloszenia") // 403
  await fits(employee, "/nie-ma-takiej-strony") // 404
})
