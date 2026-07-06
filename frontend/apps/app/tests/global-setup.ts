import { chromium, FullConfig } from "@playwright/test"

export default async function globalSetup(config: FullConfig) {
  if (process.env.NEXTAUTH_TEST_BYPASS !== "true") {
    return
  }

  const { baseURL } = config.projects[0].use
  const browser = await chromium.launch()
  const context = await browser.newContext({ baseURL })

  try {
    // HTTP request only — no page navigation so Next.js doesn't compile CSS.
    const res = await context.request.post("/api/e2e/test-signin", {
      data: { email: "e2e-pm@dev.test", sub: "test-sub-pm", persona: "pm" },
    })

    const text = await res.text()

    if (!res.ok()) {
      throw new Error(
        `test-signin returned ${res.status()} (url: ${res.url()}): ${text.slice(0, 300)} — ` +
        "is NEXTAUTH_TEST_BYPASS=true set and the stack running?"
      )
    }

    let parsed: { sessionToken?: string }
    try {
      parsed = JSON.parse(text)
    } catch {
      throw new Error(
        `test-signin returned 2xx but non-JSON body (url: ${res.url()}): ${text.slice(0, 300)}`
      )
    }
    const { sessionToken } = parsed

    // Inject the JWE session cookie explicitly so storageState() captures it
    // reliably, regardless of how the browser's native cookie jar handles
    // Set-Cookie headers from non-navigating requests.
    const url = new URL(baseURL!)
    await context.addCookies([
      {
        name:     "authjs.session-token",
        value:    sessionToken,
        domain:   url.hostname,
        path:     "/",
        httpOnly: true,
        sameSite: "Lax",
        secure:   false,
      },
    ])

    const state = await context.storageState({ path: "tests/.auth/pm.json" })
    console.log(
      `[global-setup] saved ${state.cookies.length} cookie(s): ` +
      state.cookies.map((c) => `${c.name}@${c.domain}`).join(", ")
    )
  } finally {
    await browser.close()
  }
}
