import { randomInt } from "node:crypto"

import { expect, type Browser, type Page } from "@playwright/test"

// A separate browser for one person. Each gets its own client address, because
// BetterAuth limits sign-in attempts per address.
export async function newPerson(browser: Browser): Promise<Page> {
  const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": address } })
  return context.newPage()
}

export async function submitLogin(page: Page, email: string, password: string) {
  await page.goto("/login")
  await page.getByLabel("E-mail", { exact: true }).fill(email)
  await page.getByLabel("Hasło", { exact: true }).fill(password)
  await page.getByRole("button", { name: "Zaloguj się" }).click()
}

export async function signIn(page: Page, email: string, password: string, home: string) {
  await submitLogin(page, email, password)
  await expect(page).toHaveURL(home)
}
