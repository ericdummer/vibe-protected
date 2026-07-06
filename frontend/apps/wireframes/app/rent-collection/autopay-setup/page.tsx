"use client"

import { useState } from "react"
import Link from "next/link"
import Stepper from "../../application-workflow/_components/Stepper"
import { BranchChooser } from "../../application-workflow/_components/BranchChooser"

const RC_STEPS = [
  { label: "Payment Method" },
  { label: "Autopay" },
  { label: "Done" },
]

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="rounded-lg border-l-4 px-4 py-3 text-sm"
      style={{ borderColor: "var(--color-accent)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}
    >
      <span className="font-semibold" style={{ color: "var(--color-text-base)" }}>📝 Note: </span>
      {children}
    </div>
  )
}

export default function AutopaySetupPage() {
  const [autopay, setAutopay] = useState(true)

  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-sm mx-auto">
        <Stepper current={1} steps={RC_STEPS} />

        <div
          className="rounded-xl border p-6 space-y-5"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <div>
            <h1 className="text-xl font-bold mb-1" style={{ color: "var(--color-text-base)" }}>
              Set Up Automatic Payments
            </h1>
            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
              Turn on autopay so your rent is paid automatically each month.
            </p>
          </div>

          {/* Autopay toggle */}
          <div
            className="flex items-center justify-between rounded-lg border px-4 py-3"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}
          >
            <div>
              <p className="text-sm font-medium" style={{ color: "var(--color-text-base)" }}>Automatic Payments</p>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
                Charges your default payment method each month.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAutopay((v) => !v)}
              className="relative h-6 w-11 rounded-full transition-colors shrink-0"
              style={{ background: autopay ? "var(--color-success)" : "var(--color-border)" }}
              aria-checked={autopay}
              role="switch"
            >
              <span
                className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform"
                style={{ transform: autopay ? "translateX(20px)" : "translateX(2px)" }}
              />
            </button>
          </div>

          {/* Summary card */}
          <div
            className="rounded-lg border divide-y text-sm"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}
          >
            {[
              { label: "Payment method", value: "Card ending 4242" },
              { label: "Rent amount", value: "$0,000 / mo" },
              { label: "Charge date", value: "1st of each month" },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between px-4 py-3" style={{ borderColor: "var(--color-border)" }}>
                <span style={{ color: "var(--color-text-muted)" }}>{label}</span>
                <span className="font-medium" style={{ color: "var(--color-text-base)" }}>{value}</span>
              </div>
            ))}
          </div>

          <Callout>
            If autopay is off, tenant will need to manually pay each month and relies on the reminder alerts below.
          </Callout>

          {/* Reminder alerts */}
          <div className="space-y-2">
            <div
              className="rounded-lg border px-4 py-3 text-sm"
              style={{ borderColor: "#93c5fd", background: "#eff6ff", color: "#1e40af" }}
            >
              <p className="font-medium">📅 Rent due reminder</p>
              <p className="mt-0.5 text-xs" style={{ color: "#3b82f6" }}>
                Sent a few days before rent is due, regardless of autopay status.
              </p>
            </div>
            <div
              className="rounded-lg border px-4 py-3 text-sm"
              style={{ borderColor: "#fcd34d", background: "#fffbeb", color: "#92400e" }}
            >
              <p className="font-medium">⚠️ Late fee warning</p>
              <p className="mt-0.5 text-xs" style={{ color: "#b45309" }}>
                Sent if rent is unpaid as the late fee posting date approaches.
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <Link
              href="/rent-collection/add-payment-method"
              className="flex-1 flex items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-semibold"
              style={{ borderColor: "var(--color-border)", color: "var(--color-text-base)", background: "var(--color-background)" }}
            >
              ← Prev
            </Link>
            <BranchChooser
              label="Next →"
              className="flex-1 flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
              style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
              happyPath={{ label: "Autopay saved — see confirmation", href: "/rent-collection/confirmation" }}
              errorPaths={[]}
            />
          </div>
        </div>
      </div>
    </main>
  )
}
