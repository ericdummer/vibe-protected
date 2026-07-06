import { test, expect } from "@playwright/test"
import { accounts } from "../helpers/accounts"

test("login with valid credentials redirects to pm dashboard @cognito", async ({ page }) => {
  await page.goto("/login")

  await page.fill("input[name=email]", accounts.pm.email)
  await page.fill("input[name=password]", accounts.pm.password)
  await page.click("button[type=submit]")

  await expect(page, "Login failed — run: DEVELOPER_NAME=yourname DEV_SEED_PASSWORD=... docker compose run api python -m tests.seeds.seed_auth_users").toHaveURL(/\/pm\/dashboard/, { timeout: 10_000 })
})

test("login with wrong password shows error @cognito", async ({ page }) => {
  await page.goto("/login")

  await page.fill("input[name=email]", accounts.pm.email)
  await page.fill("input[name=password]", "WrongPassword!")
  await page.click("button[type=submit]")

  await expect(page.getByText("Invalid email or password")).toBeVisible()
})
