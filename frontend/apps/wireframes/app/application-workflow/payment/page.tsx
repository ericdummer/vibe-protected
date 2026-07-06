"use client";

import Stepper from "../_components/Stepper";
import { BranchChooser } from "../_components/BranchChooser";

export default function PaymentPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-lg mx-auto">
        <Stepper current={4} />

        <div
          className="rounded-xl border p-6"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>Payment</h1>
            <div className="text-right">
              <p className="text-2xl font-bold" style={{ color: "var(--color-primary)" }}>$50.00</p>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Application fee</p>
            </div>
          </div>

          {/* Stripe iframe placeholder */}
          <div
            className="rounded-lg border p-4 mb-6"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}
          >
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text-base)" }}>
              Card number
            </label>
            <div
              className="rounded border px-3 py-2.5 text-sm flex items-center justify-between mb-3"
              style={{ borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}
            >
              <span>4242 4242 4242 4242</span>
              <span>💳</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text-base)" }}>
                  Expiry
                </label>
                <div
                  className="rounded border px-3 py-2.5 text-sm"
                  style={{ borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}
                >
                  MM / YY
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text-base)" }}>
                  CVC
                </label>
                <div
                  className="rounded border px-3 py-2.5 text-sm"
                  style={{ borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}
                >
                  •••
                </div>
              </div>
            </div>

            <label className="block text-sm font-medium mt-3 mb-1.5" style={{ color: "var(--color-text-base)" }}>
              Name on card
            </label>
            <div
              className="rounded border px-3 py-2.5 text-sm"
              style={{ borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}
            >
              Jane Smith
            </div>
          </div>

          <div
            className="flex items-center gap-2 text-xs mb-6"
            style={{ color: "var(--color-text-muted)" }}
          >
            <span style={{ color: "var(--color-success)" }}>🔒</span>
            Payment processed securely by Stripe. Best Renter never sees your card details.
          </div>

          <BranchChooser
            label="Pay $50.00 →"
            className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
            happyPath={{ label: "Payment successful — proceed to identity verification", href: "/application-workflow/verification" }}
            errorPaths={[
              { label: "Card declined — try a different card", href: "/application-workflow/payment/payment-failed" },
            ]}
          />
        </div>
      </div>
    </main>
  );
}
