import { expect, test, type Locator, type Page } from "@playwright/test"

import { ADMIN, NEW_PASSWORD } from "./env"
import { closeEveryone, createEmployee, newPerson, signIn } from "./helpers"

test.afterEach(closeEveryone)

// Ch. 22: a ticket in at most 3 steps, and error messages that say what to fix.
test("zgłoszenie w trzech krokach, błędy wskazują pole", async ({ browser }, testInfo) => {
  const run = `${testInfo.project.name}-${Date.now()}`
  const email = `kroki.${run}@e2e.test`
  const admin = await newPerson(browser)
  const employee = await newPerson(browser)
  await signIn(admin, ADMIN.email, ADMIN.password, "/admin/zgloszenia")
  await createEmployee(admin, email, NEW_PASSWORD)
  await signIn(employee, email, NEW_PASSWORD, "/moje-zgloszenia")

  await test.step("krok 1: otwarcie formularza", async () => {
    await employee.getByRole("link", { name: /^(Nowe zgłoszenie|Nowe)$/ }).filter({ visible: true }).first().click()
    await expect(employee).toHaveURL("/nowe-zgloszenie")
  })

  const send = employee.getByRole("button", { name: "Wyślij zgłoszenie" })
  await send.click()
  for (const message of ["Podaj tytuł zgłoszenia.", "Wybierz kategorię.", "Wybierz priorytet.", "Opisz problem."]) {
    await expect(employee.getByText(message)).toBeVisible()
  }

  await test.step("krok 2: wypełnienie czterech pól", async () => {
    await employee.getByLabel("Tytuł", { exact: true }).fill(`Brak sieci ${run}`)
    await employee.getByRole("combobox", { name: "Kategoria" }).click()
    await employee.getByRole("option", { name: "Sprzęt" }).click()
    await employee.locator("label").filter({ hasText: "Normalny" }).click()
    await employee.getByLabel("Opis problemu", { exact: true }).fill("Od rana nie ma sieci.")
  })

  await test.step("krok 3: wysłanie", async () => {
    await send.click()
    await expect(employee.getByText("Zgłoszenie wysłane")).toBeVisible()
  })
})

// Presses Tab until the element has the focus, as someone without a mouse would.
async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  for (let presses = 0; presses < 80; presses++) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press("Tab")
  }
  throw new Error(`Nie da się dojść klawiszem Tab do: ${target}`)
}

async function keyboardSignIn(page: Page, email: string, password: string, home: string) {
  await page.goto("/login")
  await page.waitForLoadState("networkidle")
  await tabTo(page, page.getByLabel("E-mail", { exact: true }))
  await page.keyboard.type(email)
  await tabTo(page, page.getByLabel("Hasło", { exact: true }))
  await page.keyboard.type(password)
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(home)
}

test("zgłoszenie i jego obsługa samą klawiaturą", async ({ browser }, testInfo) => {
  // Safari skips links and buttons on Tab unless the system setting says otherwise; a phone has no Tab.
  test.skip(!["chromium", "firefox"].includes(testInfo.project.name))
  const run = `${testInfo.project.name}-${Date.now()}`
  const email = `klawiatura.${run}@e2e.test`
  const title = `Nie działa mysz ${run}`
  const setup = await newPerson(browser)
  await signIn(setup, ADMIN.email, ADMIN.password, "/admin/zgloszenia")
  await createEmployee(setup, email, NEW_PASSWORD)
  const employee = await newPerson(browser)
  const key = (page: Page, name: string) => page.keyboard.press(name)

  await test.step("logowanie i nowe zgłoszenie", async () => {
    await keyboardSignIn(employee, email, NEW_PASSWORD, "/moje-zgloszenia")
    await tabTo(employee, employee.getByRole("link", { name: "Nowe zgłoszenie" }).first())
    await key(employee, "Enter")
    await expect(employee).toHaveURL("/nowe-zgloszenie")
    await tabTo(employee, employee.getByLabel("Tytuł", { exact: true }))
    await employee.keyboard.type(title)
    await tabTo(employee, employee.getByRole("combobox", { name: "Kategoria" }))
    await key(employee, "Enter")
    await expect(employee.getByRole("option").first()).toBeVisible()
    await key(employee, "ArrowDown")
    await key(employee, "Enter")
    await expect(employee.getByRole("listbox")).toBeHidden()
    await tabTo(employee, employee.getByRole("radio", { name: "Niski" }))
    await key(employee, "ArrowRight")
    await expect(employee.getByRole("radio", { name: "Normalny" })).toBeChecked()
    await tabTo(employee, employee.getByLabel("Opis problemu", { exact: true }))
    await employee.keyboard.type("Kursor się nie rusza.")
    await tabTo(employee, employee.getByRole("button", { name: "Wyślij zgłoszenie" }))
    await key(employee, "Enter")
    await expect(employee.getByText("Zgłoszenie wysłane")).toBeVisible()
  })

  await test.step("administrator zmienia status i zamyka z potwierdzeniem", async () => {
    // One session per user: this signs the setup window out.
    const admin = await newPerson(browser)
    await keyboardSignIn(admin, ADMIN.email, ADMIN.password, "/admin/zgloszenia")
    await tabTo(admin, admin.getByRole("link", { name: title }))
    await key(admin, "Enter")
    await tabTo(admin, admin.getByRole("radio", { name: "Wysłane" }))
    await key(admin, "ArrowDown")
    await tabTo(admin, admin.getByRole("button", { name: "Zapisz status" }))
    await key(admin, "Enter")
    await expect(admin.getByText("Status: Wysłane → W trakcie")).toBeVisible()

    await tabTo(admin, admin.getByRole("radio", { name: "W trakcie" }))
    await key(admin, "ArrowDown")
    await tabTo(admin, admin.getByRole("button", { name: "Zapisz status" }))
    await key(admin, "Enter")
    // The dialog takes the focus over once it has opened.
    const dialog = admin.getByRole("alertdialog")
    await expect(dialog.locator(":focus")).toHaveCount(1)
    await tabTo(admin, dialog.getByRole("button", { name: "Zamknij zgłoszenie" }))
    await key(admin, "Enter")
    await expect(admin.getByText("Zgłoszenie jest zamknięte i dostępne tylko do odczytu.")).toBeVisible()

    await tabTo(admin, admin.getByRole("button", { name: /^Powiadomienia/ }))
    await key(admin, "Enter")
    await expect(admin.getByRole("menu")).toBeVisible()
    await key(admin, "Escape")
    await expect(admin.getByRole("menu")).toBeHidden()
  })
})
