"use client"

import { useState } from "react"
import Link from "next/link"

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-l-4 px-4 py-3 text-sm" style={{ borderColor: "var(--color-accent)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}>
      <span className="font-semibold" style={{ color: "var(--color-text-base)" }}>📝 Note: </span>
      {children}
    </div>
  )
}

export default function TenantSigningPage() {
  const [name, setName] = useState("Jordan Smith")
  const [agreed, setAgreed] = useState(false)

  return (
    <main className="min-h-screen py-10 px-4 pb-24" style={{ background: "var(--color-background)" }}>
      <div className="max-w-[440px] mx-auto">

        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
          {/* Minimal topbar — no back link, no avatar; tenant has no account */}
          <div className="flex items-center justify-center px-5 py-3.5 border-b" style={{ borderColor: "var(--color-border)" }}>
            <span className="text-sm font-bold" style={{ color: "var(--color-primary)" }}>PM App — Lease Signing</span>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>Review & Sign Your Lease</h1>
              <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>123 Main St, Unit 4B · 08/01/2026 – 07/31/2027</p>
            </div>

            {/* Lease document preview (scrollable in real app) */}
            <div
              className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center h-44 text-sm gap-1"
              style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-muted)" }}
            >
              <span>FULL LEASE DOCUMENT TEXT</span>
              <span className="text-xs">(scrollable)</span>
            </div>

            {/* Typed name field */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text-base)" }}>
                Type Your Full Legal Name to Sign
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-base)" }}
              />
            </div>

            {/* Signature rendering */}
            <div
              className="rounded-xl border-2 px-5 py-5 text-center text-xl"
              style={{
                borderColor: "var(--color-primary)",
                background: "color-mix(in srgb, var(--color-primary) 6%, var(--color-background))",
                color: "var(--color-primary)",
                fontFamily: '"Brush Script MT", cursive',
                borderStyle: "dashed",
              }}
            >
              {name || "Your signature"}
            </div>

            {/* Consent checkbox */}
            <label className="flex items-start gap-3 cursor-pointer">
              <div
                className="mt-0.5 h-4 w-4 rounded border-2 shrink-0 flex items-center justify-center"
                onClick={() => setAgreed(!agreed)}
                style={{
                  borderColor: agreed ? "var(--color-primary)" : "var(--color-border)",
                  background: agreed ? "var(--color-primary)" : "var(--color-background)",
                }}
              >
                {agreed && <span className="text-[10px] font-bold" style={{ color: "var(--color-primary-fg)" }}>✓</span>}
              </div>
              <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                I have read and agree to the terms of this lease. I understand that typing my name above and checking this box serves as my electronic signature.
              </span>
            </label>

            <button
              type="button"
              className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-opacity"
              style={{
                background: "var(--color-primary)",
                color: "var(--color-primary-fg)",
                opacity: agreed && name.trim() ? 1 : 0.5,
              }}
            >
              Sign Lease
            </button>

            <Callout>
              No app account or login required — this page is reached only via the unique link emailed to the tenant. Signing records typed name + checkbox + timestamp.
            </Callout>

            <Callout>
              After signing, the tenant sees a simple confirmation (not shown as a separate screen) and the PM&apos;s <Link href="/online-leases/status-dashboard" className="underline" style={{ color: "var(--color-primary)" }}>dashboard status</Link> updates to &quot;Signed.&quot;
            </Callout>
          </div>
        </div>

        <p className="mt-4 text-center text-xs" style={{ color: "var(--color-text-muted)" }}>
          ← Back to{" "}
          <Link href="/online-leases" className="underline" style={{ color: "var(--color-primary)" }}>
            PM flow overview
          </Link>
        </p>
      </div>
    </main>
  )
}
