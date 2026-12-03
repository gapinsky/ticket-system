import { expect, test } from "@playwright/test"

import { ADMIN } from "./env"
import { newPerson, signIn, submitLogin, closeEveryone } from "./helpers"

test.afterEach(closeEveryone)

// F01, F02, F03

test("niezalogowany trafia na logowanie", async ({ page }) => {
  await page.goto("/admin/zgloszenia")
  await expect(page).toHaveURL("/login")
})

test("błędne hasło pokazuje komunikat i nie loguje", async ({ browser }) => {
  const page = await newPerson(browser)
  await submitLogin(page, ADMIN.email, "Zle-Haslo-000")
  await expect(page.getByText("Nie można się zalogować")).toBeVisible()
  await expect(page).toHaveURL("/login")
})

test("administrator loguje się i wylogowuje", async ({ browser }) => {
  const page = await newPerson(browser)
  await signIn(page, ADMIN.email, ADMIN.password, "/admin/zgloszenia")
  await expect(page.getByRole("heading", { name: "Zgłoszenia", exact: true })).toBeVisible()

  await page.getByRole("button", { name: "Wyloguj" }).click()
  await expect(page).toHaveURL("/login")
  await page.goto("/admin/zgloszenia")
  await expect(page).toHaveURL("/login")
})
