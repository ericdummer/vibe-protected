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

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-l-4 px-4 py-3 text-sm" style={{ borderColor: "var(--color-accent)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}>
      <span className="font-semibold" style={{ color: "var(--color-text-base)" }}>📝 Note: </span>
      {children}
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border px-4 py-3" style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}>
      <p className="text-[10px] font-bold uppercase tracking-wide mb-0.5" style={{ color: "var(--color-text-muted)" }}>{label}</p>
      <p className="text-sm font-medium" style={{ color: "var(--color-text-base)" }}>{value}</p>
    </div>
  )
}

export default function ReviewSendPage() {
  const [notifyOwner, setNotifyOwner] = useState(false)

  return (
    <main className="min-h-screen py-10 px-4 pb-24" style={{ background: "var(--color-background)" }}>
      <div className="max-w-[440px] mx-auto">
        <Stepper current={3} steps={PM_STEPS} />

        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
          <div className="flex items-center justify-between px-5 py-3.5 border-b" style={{ borderColor: "var(--color-border)" }}>
            <Link href="/online-leases/select-tenant" className="text-xs" style={{ color: "var(--color-text-muted)" }}>← Back</Link>
            <span className="text-sm font-bold" style={{ color: "var(--color-primary)" }}>PM App</span>
            <div className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold" style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}>SR</div>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>Review Before Sending</h1>
              <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>Double-check the details before this goes out</p>
            </div>

            {/* Document preview placeholder */}
            <div
              className="rounded-xl border-2 border-dashed flex items-center justify-center h-28 text-sm"
              style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-muted)" }}
            >
              LEASE DOCUMENT PREVIEW
            </div>

            <div className="space-y-2">
              <SummaryRow label="Property" value="123 Main St, Unit 4B" />
              <SummaryRow label="Tenant" value="Jordan Smith — jordan.smith@example.com" />
              <SummaryRow label="Lease Term" value="08/01/2026 – 07/31/2027" />
            </div>

            {/* Owner notify checkbox */}
            <label className="flex items-start gap-3 cursor-pointer">
              <div
                className="mt-0.5 h-4 w-4 rounded border-2 shrink-0 flex items-center justify-center"
                onClick={() => setNotifyOwner(!notifyOwner)}
                style={{
                  borderColor: notifyOwner ? "var(--color-primary)" : "var(--color-border)",
                  background: notifyOwner ? "var(--color-primary)" : "var(--color-background)",
                }}
              >
                {notifyOwner && <span className="text-[10px] font-bold" style={{ color: "var(--color-primary-fg)" }}>✓</span>}
              </div>
              <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                Notify owner with a copy once fully signed
              </span>
            </label>

            <Callout>
              Owner does not sign — this checkbox only controls whether they receive an informational copy after the tenant signs.
            </Callout>

            <Callout>
              Sending triggers an email to the tenant with a unique signing link. See the <Link href="/online-leases/tenant-signing" className="underline" style={{ color: "var(--color-primary)" }}>tenant signing screen</Link>.
            </Callout>
          </div>

          <div className="flex items-center justify-between px-5 py-4 border-t" style={{ borderColor: "var(--color-border)" }}>
            <Link href="/online-leases/select-tenant" className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2.5 text-sm font-semibold" style={{ borderColor: "var(--color-primary)", color: "var(--color-primary)", background: "var(--color-background)" }}>
              ← Prev
            </Link>
            <Link href="/online-leases/status-dashboard" className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold" style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}>
              Send Lease →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
