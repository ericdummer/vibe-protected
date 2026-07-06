"use client"

import { useState } from "react"
import Link from "next/link"
import Stepper from "../../application-workflow/_components/Stepper"

const PM_STEPS = [
  { label: "Source" },
  { label: "Details" },
  { label: "Tenant" },
  { label: "Send" },
]

const tenants = [
  { initials: "JS", name: "Jordan Smith",  email: "jordan.smith@example.com" },
  { initials: "AR", name: "Alex Rivera",   email: "alex.rivera@example.com" },
  { initials: "TC", name: "Taylor Chen",   email: "taylor.chen@example.com" },
]

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-l-4 px-4 py-3 text-sm" style={{ borderColor: "var(--color-accent)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}>
      <span className="font-semibold" style={{ color: "var(--color-text-base)" }}>📝 Note: </span>
      {children}
    </div>
  )
}

export default function SelectTenantPage() {
  const [selected, setSelected] = useState("Jordan Smith")
  const [search, setSearch] = useState("")

  const filtered = tenants.filter(
    (t) => t.name.toLowerCase().includes(search.toLowerCase()) || t.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <main className="min-h-screen py-10 px-4 pb-24" style={{ background: "var(--color-background)" }}>
      <div className="max-w-[440px] mx-auto">
        <Stepper current={2} steps={PM_STEPS} />

        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
          <div className="flex items-center justify-between px-5 py-3.5 border-b" style={{ borderColor: "var(--color-border)" }}>
            <Link href="/online-leases/template-details" className="text-xs" style={{ color: "var(--color-text-muted)" }}>← Back</Link>
            <span className="text-sm font-bold" style={{ color: "var(--color-primary)" }}>PM App</span>
            <div className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold" style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}>SR</div>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>Who Is This Lease For?</h1>
              <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>Select the tenant to send this lease to</p>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text-base)" }}>Search Tenants</label>
              <input
                type="text"
                placeholder="Search by name or email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-base)" }}
              />
            </div>

            <div className="space-y-2">
              {filtered.map((t) => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setSelected(t.name)}
                  className="w-full text-left rounded-xl border p-3 transition-colors"
                  style={{
                    borderColor: selected === t.name ? "var(--color-primary)" : "var(--color-border)",
                    borderWidth: selected === t.name ? "2px" : "1px",
                    background: selected === t.name ? "color-mix(in srgb, var(--color-primary) 6%, var(--color-background))" : "var(--color-background)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                      style={{ background: "var(--color-secondary, #0d9488)", color: "#fff" }}
                    >
                      {t.initials}
                    </div>
                    <div>
                      <p className="text-sm font-semibold" style={{ color: "var(--color-text-base)" }}>{t.name}</p>
                      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{t.email}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <Callout>
              Single tenant only for this version — no co-signers or multiple tenants per lease yet.
            </Callout>
          </div>

          <div className="flex items-center justify-between px-5 py-4 border-t" style={{ borderColor: "var(--color-border)" }}>
            <Link href="/online-leases/template-details" className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2.5 text-sm font-semibold" style={{ borderColor: "var(--color-primary)", color: "var(--color-primary)", background: "var(--color-background)" }}>
              ← Prev
            </Link>
            <Link href="/online-leases/review-send" className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold" style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}>
              Next →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
