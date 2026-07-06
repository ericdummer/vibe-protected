import { test, expect } from "@playwright/test"
import { accounts } from "../helpers/accounts"

test("create-account redirects to /verify with email in URL @cognito", async ({ page }) => {
  const uid = Date.now()
  const email = `e2e-${uid}@dev.test`
  const company = `Playwright Corp ${uid}`

  await page.goto("/create-account")
  await page.fill("input[name=firstName]", "Jane")
  await page.fill("input[name=lastName]", "Doe")
  await page.fill("input[name=email]", email)
  await page.fill("input[name=password]", "Test1234!")
  await page.fill("input[name=companyName]", company)
  await page.click("button[type=submit]")

  await page.waitForURL(/\/verify\?email=/)
  await expect(page.locator("input[name=code]")).toBeVisible()
})

test("create-account with existing company name shows error @cognito", async ({ page }) => {
  await page.goto("/create-account")
  await page.fill("input[name=firstName]", "Jane")
  await page.fill("input[name=lastName]", "Doe")
  await page.fill("input[name=email]", `e2e-${Date.now()}@dev.test`)
  await page.fill("input[name=password]", "Test1234!")
  await page.fill("input[name=companyName]", "E2E Corp")
  await page.click("button[type=submit]")

  await expect(page.getByText("A workspace with this company name already exists.")).toBeVisible()
})

test("create-account with existing email shows error @cognito", async ({ page }) => {
  await page.goto("/create-account")
  await page.fill("input[name=firstName]", "Jane")
  await page.fill("input[name=lastName]", "Doe")
  await page.fill("input[name=email]", accounts.pm.email)
  await page.fill("input[name=password]", "Test1234!")
  await page.fill("input[name=companyName]", "Playwright Corp")
  await page.click("button[type=submit]")

  await expect(page.getByText("An account with this email already exists.")).toBeVisible()
})

test("create-account with weak password shows error @cognito", async ({ page }) => {
  await page.goto("/create-account")
  await page.fill("input[name=firstName]", "Jane")
  await page.fill("input[name=lastName]", "Doe")
  await page.fill("input[name=email]", `e2e-${Date.now()}@dev.test`)
  await page.fill("input[name=password]", "abc")
  await page.fill("input[name=companyName]", "Playwright Corp")
  await page.click("button[type=submit]")

  await expect(page.getByText(/Password must be at least 8 characters/)).toBeVisible()
})
