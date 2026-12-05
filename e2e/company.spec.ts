import { expect, test } from "@playwright/test"

import { ADMIN, BASE_URL, NEW_PASSWORD } from "./env"
import { closeEveryone, createEmployee, newPerson, signIn } from "./helpers"

test.afterEach(closeEveryone)

// The "Firma" screen: departments and positions used by the account form.
test("dział: dodanie, zmiana nazwy i usunięcie przypisanego", async ({ browser }, testInfo) => {
  const run = `${testInfo.project.name}-${Date.now()}`
  const name = `Dział ${run}`
  const renamed = `${name} nowy`
  const email = `dzial.${run}@e2e.test`
  const admin = await newPerson(browser)
  await signIn(admin, ADMIN.email, ADMIN.password, "/admin/zgloszenia")
  await admin.goto("/admin/firma")
  const departments = admin.getByRole("list", { name: "Działy" })
  const add = admin.getByRole("textbox", { name: "Dodaj dział" })
  const addButton = admin.locator("form").filter({ has: add }).getByRole("button", { name: "Dodaj" })

  await test.step("pusta i powtórzona nazwa są odrzucane", async () => {
    await addButton.click()
    await expect(admin.getByText("Podaj nazwę.")).toBeVisible()
    await add.fill(name)
    await addButton.click()
    await expect(departments.getByText(name, { exact: true })).toBeVisible()
    await expect(add).toHaveValue("")
    await add.fill(name.toUpperCase())
    await addButton.click()
    await expect(admin.getByText("Taka nazwa już istnieje.")).toBeVisible()
  })

  await test.step("zmiana nazwy", async () => {
    await admin.getByRole("button", { name: `Edytuj: ${name}` }).click()
    const field = admin.getByRole("textbox", { name: `Nowa nazwa: ${name}` })
    await field.fill(renamed)
    await field.press("Enter")
    await expect(departments.getByText(renamed, { exact: true })).toBeVisible()
  })

  await test.step("dział można wybrać w koncie", async () => {
    await createEmployee(admin, email, NEW_PASSWORD, renamed)
  })

  await test.step("usunięcie przypisanego ostrzega i czyści pole w koncie", async () => {
    await admin.goto("/admin/firma")
    await admin.getByRole("button", { name: `Usuń: ${renamed}` }).click()
    const dialog = admin.getByRole("alertdialog")
    await expect(dialog).toContainText("Do tego działu jest przypisana 1 osoba")
    await dialog.getByRole("button", { name: "Usuń dział" }).click()
    await expect(departments.getByText(renamed, { exact: true })).toBeHidden()
  })

  await test.step("pracownik nie ma dostępu do ekranu ani endpointów", async () => {
    const employee = await newPerson(browser)
    await signIn(employee, email, NEW_PASSWORD, "/moje-zgloszenia")
    expect((await employee.goto("/admin/firma"))?.status()).toBe(403)
    const response = await employee.request.post("/api/company/departments", {
      headers: { origin: BASE_URL },
      data: { name: `Obcy ${run}` },
    })
    expect(response.status()).toBe(403)
    // The account lost the deleted department.
    await admin.goto("/admin/konta")
    await expect(admin.getByText(renamed)).toHaveCount(0)
  })
})
