"use client"

import { useState } from "react"
import Stepper from "../../application-workflow/_components/Stepper"
import { BranchChooser } from "../../application-workflow/_components/BranchChooser"

const RC_STEPS = [
  { label: "Payment Method" },
  { label: "Autopay" },
  { label: "Done" },
]

type Method = "card" | "ach" | "other"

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

export default function AddPaymentMethodPage() {
  const [method, setMethod] = useState<Method>("card")

  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-sm mx-auto">
        <Stepper current={0} steps={RC_STEPS} />

        <div
          className="rounded-xl border p-6 space-y-5"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <div>
            <h1 className="text-xl font-bold mb-1" style={{ color: "var(--color-text-base)" }}>
              Add a Payment Method
            </h1>
            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
              You&apos;re approved! Set up how you&apos;d like to pay your deposit and rent.
            </p>
          </div>

          {/* Payment type selector */}
          <div className="space-y-2">
            {(["card", "ach", "other"] as Method[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className="w-full flex items-center gap-3 rounded-lg border px-4 py-3 text-sm text-left transition-colors"
                style={{
                  borderColor: method === m ? "var(--color-primary)" : "var(--color-border)",
                  background: method === m ? "color-mix(in srgb, var(--color-primary) 8%, var(--color-background))" : "var(--color-background)",
                  color: "var(--color-text-base)",
                }}
              >
                <span
                  className="h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0"
                  style={{ borderColor: method === m ? "var(--color-primary)" : "var(--color-border)" }}
                >
                  {method === m && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: "var(--color-primary)" }}
                    />
                  )}
                </span>
                <span className="font-medium">
                  {m === "card" ? "Credit / Debit Card" : m === "ach" ? "Bank Account (ACH)" : "Other"}
                </span>
              </button>
            ))}
          </div>

          <Callout>
            Tenant picks one method type here; the fields below change depending on the selection (e.g. card number vs. routing/account number).
          </Callout>

          {/* Dynamic form fields */}
          {method === "card" && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text-base)" }}>
                  Card Number
                </label>
                <input
                  type="text"
                  placeholder="•••• •••• •••• ••••"
                  className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
                  style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-base)" }}
                />
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text-base)" }}>
                    Expiration
                  </label>
                  <input
                    type="text"
                    placeholder="MM / YY"
                    className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
                    style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-base)" }}
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text-base)" }}>
                    Billing ZIP
                  </label>
                  <input
                    type="text"
                    placeholder="00000"
                    className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
                    style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-base)" }}
                  />
                </div>
              </div>
            </div>
          )}

          {method === "ach" && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text-base)" }}>
                  Routing Number
                </label>
                <input
                  type="text"
                  placeholder="•••••••••"
                  className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
                  style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-base)" }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text-base)" }}>
                  Account Number
                </label>
                <input
                  type="text"
                  placeholder="•••••••••••"
                  className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
                  style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-base)" }}
                />
              </div>
            </div>
          )}

          {method === "other" && (
            <div
              className="rounded-lg border px-4 py-3 text-sm text-center"
              style={{ borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}
            >
              Other payment method fields TBD
            </div>
          )}

          <Callout>
            Deposit payment may happen right after this step, or before it — open question, see PRD Section 8.
          </Callout>

          <BranchChooser
            label="Next →"
            className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
            happyPath={{ label: "Payment method saved — set up autopay", href: "/rent-collection/autopay-setup" }}
            errorPaths={[]}
          />
        </div>
      </div>
    </main>
  )
}
