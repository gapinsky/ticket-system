import { expect, test } from "@playwright/test"

import { ADMIN, NEW_PASSWORD } from "./env"
import { newPerson, signIn, submitLogin } from "./helpers"

// The whole life of a ticket: F04 account, F09 new ticket, F11 status, F20 archive.
test("od założenia konta do zgłoszenia w archiwum", async ({ browser }, testInfo) => {
  // Every browser project uses the same database, so the names must not repeat.
  const run = `${testInfo.project.name}-${Date.now()}`
  const email = `pracownik.${run}@e2e.test`
  const title = `Nie działa drukarka ${run}`
  const admin = await newPerson(browser)
  const employee = await newPerson(browser)

  await test.step("administrator zakłada konto pracownika", async () => {
    await signIn(admin, ADMIN.email, ADMIN.password, "/admin/zgloszenia")
    await admin.goto("/admin/konta")
    await admin.getByRole("link", { name: "Dodaj konto" }).click()
    await admin.getByLabel("Imię", { exact: true }).fill("Piotr")
    await admin.getByLabel("Nazwisko", { exact: true }).fill("Próbny")
    await admin.getByLabel("E-mail", { exact: true }).fill(email)
    await admin.getByLabel("Hasło", { exact: true }).fill(NEW_PASSWORD)
    await admin.getByLabel("Powtórz hasło", { exact: true }).fill(NEW_PASSWORD)
    await admin.getByRole("button", { name: "Utwórz konto" }).click()
    await expect(admin.getByText("Konto utworzone")).toBeVisible()
    await expect(admin).toHaveURL("/admin/konta")
  })

  await test.step("pracownik wysyła zgłoszenie", async () => {
    await signIn(employee, email, NEW_PASSWORD, "/moje-zgloszenia")
    await employee.getByRole("link", { name: "Nowe zgłoszenie" }).first().click()

    // An empty form is not sent.
    await employee.getByRole("button", { name: "Wyślij zgłoszenie" }).click()
    await expect(employee.getByText("Uzupełnij wymagane pola")).toBeVisible()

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
  })

  const ticketPath = new URL(employee.url()).pathname

  await test.step("administrator rozpoczyna realizację", async () => {
    await admin.goto("/admin/zgloszenia")
    await admin.getByRole("link", { name: title }).click()
    await admin.locator("label").filter({ hasText: "W trakcie" }).click()
    await admin.getByRole("button", { name: "Zapisz status" }).click()
    await expect(admin.getByText("Status: Wysłane → W trakcie")).toBeVisible()
  })

  await test.step("administrator zamyka zgłoszenie po potwierdzeniu", async () => {
    await admin.locator("label").filter({ hasText: "Przenosi zgłoszenie do archiwum" }).click()
    await admin.getByRole("button", { name: "Zapisz status" }).click()
    await admin.getByRole("button", { name: "Zamknij zgłoszenie" }).click()
    await expect(admin.getByText("Zgłoszenie jest zamknięte i dostępne tylko do odczytu.")).toBeVisible()
  })

  await test.step("zgłoszenie jest w archiwum obu stron, z historią", async () => {
    await employee.goto(ticketPath)
    await expect(employee.getByText("Status: W trakcie → Zamknięte")).toBeVisible()
    await employee.goto("/moje-zgloszenia?widok=archiwum")
    await expect(employee.getByRole("link", { name: title })).toBeVisible()
    await admin.goto("/admin/zgloszenia?widok=archiwum")
    await expect(admin.getByRole("link", { name: title })).toBeVisible()
  })

  await test.step("pracownik nie wejdzie do panelu administratora", async () => {
    const response = await employee.goto("/admin/zgloszenia")
    expect(response?.status()).toBe(403)
  })

  await test.step("dezaktywowane konto nie zaloguje się", async () => {
    await admin.goto("/admin/konta")
    // A table row on a computer, a card on a phone: both are links with the e-mail nearby.
    const account = testInfo.project.name === "phone"
      ? admin.getByRole("link").filter({ hasText: email })
      : admin.getByRole("row").filter({ hasText: email }).getByRole("link")
    await account.click()
    await admin.getByRole("button", { name: "Dezaktywuj konto" }).click()
    await admin.getByRole("alertdialog").getByRole("button", { name: "Dezaktywuj konto" }).click()
    await expect(admin.getByText("Konto dezaktywowane")).toBeVisible()

    const again = await newPerson(browser)
    await submitLogin(again, email, NEW_PASSWORD)
    await expect(again.getByText("Nie można się zalogować")).toBeVisible()
  })
})
