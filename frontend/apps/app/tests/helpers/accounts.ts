// Account definitions live in the backend seed file (non-sensitive, committed).
// Only the password is an env var — never hardcoded here.
// To add a persona: update backend/tests/seeds/e2e_accounts.json and re-run the seed.

import accountDefs from "../../../../../backend/tests/seeds/e2e_accounts.json"

const password = process.env.DEV_SEED_PASSWORD ?? ""
if (!password) throw new Error("DEV_SEED_PASSWORD env var is required — see frontend/apps/app/.env.local.example")

export type TestAccount = {
  persona: string
  email: string
  firstName: string
  lastName: string
  company: string
  password: string
}

type AccountDef = {
  persona: string
  email: string
  firstName: string
  lastName: string
  company: string
}

export const accounts: Record<string, TestAccount> = Object.fromEntries(
  (accountDefs as AccountDef[]).map((a) => [a.persona, { ...a, password }])
)
