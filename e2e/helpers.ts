import { randomInt } from "node:crypto"

import { expect, type Browser, type Page } from "@playwright/test"

// A separate browser for one person. Each gets its own client address, because
// BetterAuth limits sign-in attempts per address.
export async function newPerson(browser: Browser): Promise<Page> {
  const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": address } })
  return context.newPage()
}

// Browsers opened with newPerson are not closed by Playwright; left open, they slow down the next tests.
export async function closeEveryone({ browser }: { browser: Browser }) {
  await Promise.all(browser.contexts().map((context) => context.close()))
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

// F04: the administrator (already signed in) creates an employee account through the panel.
export async function createEmployee(admin: Page, email: string, password: string, department?: string) {
  await admin.goto("/admin/konta")
  await admin.getByRole("link", { name: "Dodaj konto" }).click()
  await admin.getByLabel("Imię", { exact: true }).fill("Piotr")
  await admin.getByLabel("Nazwisko", { exact: true }).fill("Próbny")
  await admin.getByLabel("E-mail", { exact: true }).fill(email)
  await admin.getByLabel("Hasło", { exact: true }).fill(password)
  await admin.getByLabel("Powtórz hasło", { exact: true }).fill(password)
  if (department) {
    await admin.getByRole("combobox", { name: "Dział" }).click()
    await admin.getByRole("option", { name: department, exact: true }).click()
  }
  await admin.getByRole("button", { name: "Utwórz konto" }).click()
  await expect(admin.getByText("Konto utworzone")).toBeVisible()
  await expect(admin).toHaveURL("/admin/konta")
}

// F09: the signed-in employee sends a ticket and opens it. Returns the address of the ticket.
export async function reportTicket(employee: Page, title: string): Promise<string> {
  await employee.goto("/nowe-zgloszenie")
  await employee.getByLabel("Tytuł", { exact: true }).fill(title)
  await employee.getByRole("combobox", { name: "Kategoria" }).click()
  await employee.getByRole("option", { name: "Sprzęt" }).click()
  await employee.locator("label").filter({ hasText: "Wysoki" }).click()
  await employee.getByLabel("Opis problemu", { exact: true }).fill("Drukarka nie pobiera papieru.")
  await employee.getByRole("button", { name: "Wyślij zgłoszenie" }).click()

  await expect(employee.getByText("Zgłoszenie wysłane")).toBeVisible()
  await expect(employee).toHaveURL("/moje-zgloszenia")
  await employee.getByRole("link", { name: title }).click()
  await expect(employee.getByRole("heading", { name: /^Zgłoszenie #\d+$/ })).toBeVisible()
  return new URL(employee.url()).pathname
}
