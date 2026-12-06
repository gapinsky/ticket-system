import { expect, test, type Page } from "@playwright/test"

import { sql } from "../db"
import { ADMIN, NEW_PASSWORD } from "../env"
import { closeEveryone, createEmployee, newPerson, signIn } from "../helpers"

test.afterEach(closeEveryone)

// Ch. 22: the list loads in under 2 s, searching and filtering take under 1 s with 1000 tickets.
const LIST_LIMIT_MS = 2_000
const FILTER_LIMIT_MS = 1_000
const TICKETS = 1_000
const REPEATS = 5
const AUTHOR = "wydajnosc@e2e.test"
const NEEDLE = "Szukana igła w stogu siana"

// 1000 tickets of one employee: 400 sent, 200 in progress, 400 closed. Seeded once for all browsers.
function seed() {
  if (sql("select count(*) from tickets where title like 'Wydajność %'") !== "0") return
  sql(`
    insert into tickets (title, description, author_id, category_id, priority, created_at)
    select 'Wydajność ' || n,
           repeat('Opis problemu ze sprzętem i siecią. ', 20) || n,
           (select id from users where email = '${AUTHOR}'),
           (select id from categories order by name offset n % 3 limit 1),
           (array['LOW', 'NORMAL', 'HIGH', 'CRITICAL'])[1 + n % 4]::ticket_priority,
           now() - interval '30 days' + n * interval '1 minute'
    from generate_series(1, ${TICKETS - 1}) as n;
    insert into tickets (title, description, author_id, category_id, priority, created_at)
    select '${NEEDLE}', 'Jedyne takie zgłoszenie.', u.id, c.id, 'LOW', now() - interval '60 days'
    from users u, categories c where u.email = '${AUTHOR}' order by c.name limit 1;
    update tickets set started_at = now(),
           assignee_id = (select id from users where email = '${ADMIN.email}')
    where title like 'Wydajność %' and ticket_number % 5 in (0, 1, 2);
    update tickets set completed_at = now()
    where title like 'Wydajność %' and ticket_number % 5 in (1, 2);
    analyze;
  `)
}

async function measure(action: () => Promise<unknown>) {
  const started = performance.now()
  await action()
  return Math.round(performance.now() - started)
}

const needle = (page: Page) => page.getByRole("link", { name: NEEDLE }).filter({ visible: true })

test("listy, wyszukiwanie i filtry przy 1000 zgłoszeń", async ({ browser }, testInfo) => {
  const admin = await newPerson(browser)
  await signIn(admin, ADMIN.email, ADMIN.password, "/admin/zgloszenia")
  if (sql(`select count(*) from users where email = '${AUTHOR}'`) === "0") {
    await createEmployee(admin, AUTHOR, NEW_PASSWORD)
  }
  seed()
  const employee = await newPerson(browser)
  await signIn(employee, AUTHOR, NEW_PASSWORD, "/moje-zgloszenia")

  const times: Record<string, number[]> = {}
  const record = (name: string, ms: number) => (times[name] ??= []).push(ms)
  // The first ticket link of a loaded list, as a table row or a card.
  const firstTicket = (page: Page) =>
    page.getByRole("link", { name: /Wydajność \d+/ }).filter({ visible: true }).first()

  for (let round = 0; round < REPEATS; round++) {
    for (const [name, page, path] of [
      ["lista administratora", admin, "/admin/zgloszenia"],
      ["archiwum administratora", admin, "/admin/zgloszenia?widok=archiwum"],
      ["lista pracownika", employee, "/moje-zgloszenia"],
    ] as const) {
      record(name, await measure(async () => {
        await page.goto(path)
        await expect(firstTicket(page)).toBeVisible()
      }))
    }

    // From typing to the result, with the 300 ms the search field waits for the next key.
    await admin.goto("/admin/zgloszenia")
    await expect(firstTicket(admin)).toBeVisible()
    await admin.waitForLoadState("load")
    record("wyszukiwanie", await measure(async () => {
      await admin.getByRole("searchbox", { name: "Szukaj zgłoszeń" }).fill("igła w stogu")
      await expect(needle(admin)).toBeVisible()
      await expect(firstTicket(admin)).toBeHidden()
    }))

    await admin.goto("/admin/zgloszenia")
    await expect(firstTicket(admin)).toBeVisible()
    await admin.waitForLoadState("load")
    await admin.getByRole("combobox", { name: "Status" }).click()
    record("filtr statusu", await measure(async () => {
      await admin.getByRole("option", { name: "W trakcie" }).click()
      await expect(admin).toHaveURL(/status=IN_PROGRESS/)
      await expect(admin.getByText("Wysłane", { exact: true }).filter({ visible: true })).toHaveCount(1)
    }))
  }

  for (const [name, values] of Object.entries(times)) {
    const sortedTimes = [...values].sort((a, b) => a - b)
    const median = sortedTimes[Math.floor(sortedTimes.length / 2)]
    const worst = sortedTimes.at(-1)!
    console.log(`WYNIK|${testInfo.project.name}|${name}|mediana ${median} ms|najgorszy ${worst} ms`)
    const limit = name === "wyszukiwanie" || name === "filtr statusu" ? FILTER_LIMIT_MS : LIST_LIMIT_MS
    expect.soft(worst, name).toBeLessThan(limit)
  }
})
