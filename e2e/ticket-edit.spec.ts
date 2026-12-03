import { expect, test } from "@playwright/test"

import { ADMIN, NEW_PASSWORD } from "./env"
import { createEmployee, newPerson, reportTicket, signIn, closeEveryone } from "./helpers"

test.afterEach(closeEveryone)

// F12, F13 and the edit lock (ch. 15.4).
test("autor edytuje i usuwa wysłane zgłoszenie", async ({ browser }, testInfo) => {
  const run = `${testInfo.project.name}-${Date.now()}`
  const email = `autor.${run}@e2e.test`
  const title = `Zepsuty monitor ${run}`
  const changed = `${title} po poprawce`
  const admin = await newPerson(browser)
  const employee = await newPerson(browser)

  await signIn(admin, ADMIN.email, ADMIN.password, "/admin/zgloszenia")
  await createEmployee(admin, email, NEW_PASSWORD)
  await signIn(employee, email, NEW_PASSWORD, "/moje-zgloszenia")
  const ticketPath = await reportTicket(employee, title)
  const adminPath = `/admin${ticketPath}`

  await test.step("w czasie edycji administrator nie może rozpocząć", async () => {
    await employee.getByRole("link", { name: "Edytuj zgłoszenie" }).click()
    await expect(employee.getByRole("button", { name: "Zapisz zmiany" })).toBeEnabled()
    await admin.goto(adminPath)
    await expect(admin.getByText("Autor właśnie edytuje zgłoszenie")).toBeVisible()
  })

  await test.step("zapis zmian trafia do historii i zwalnia blokadę", async () => {
    await employee.getByLabel("Tytuł", { exact: true }).fill(changed)
    await employee.locator("label").filter({ hasText: "Krytyczny" }).click()
    await employee.getByRole("button", { name: "Zapisz zmiany" }).click()
    await expect(employee).toHaveURL(ticketPath)
    await expect(employee.getByText("Priorytet: Wysoki → Krytyczny")).toBeVisible()
    await admin.reload()
    await expect(admin.getByText("Autor właśnie edytuje zgłoszenie")).toBeHidden()
  })

  await test.step("anulowanie edycji też zwalnia blokadę", async () => {
    await employee.getByRole("link", { name: "Edytuj zgłoszenie" }).click()
    await expect(employee.getByRole("button", { name: "Zapisz zmiany" })).toBeEnabled()
    const released = employee.waitForResponse(
      (response) => response.url().endsWith("/lock") && response.request().method() === "DELETE",
    )
    await employee.getByRole("link", { name: "Anuluj" }).click()
    await released
    await admin.reload()
    await expect(admin.getByText("Autor właśnie edytuje zgłoszenie")).toBeHidden()
  })

  await test.step("usunięte zgłoszenie znika u obu stron", async () => {
    await employee.getByRole("button", { name: "Usuń zgłoszenie" }).click()
    await employee.getByRole("alertdialog").getByRole("button", { name: "Usuń zgłoszenie" }).click()
    await expect(employee.getByText("Zgłoszenie usunięte")).toBeVisible()
    await expect(employee).toHaveURL("/moje-zgloszenia")
    await expect(employee.getByRole("link", { name: changed })).toBeHidden()
    expect((await admin.goto(adminPath))?.status()).toBe(404)
  })
})
