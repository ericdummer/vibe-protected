"use client";

import Link from "next/link";
import { useState } from "react";
import Stepper from "../_components/Stepper";

export default function FeeTermsPage() {
  const [accepted, setAccepted] = useState(false);

  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-lg mx-auto">
        <Stepper current={3} />

        <div
          className="rounded-xl border p-6"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <h1 className="text-xl font-bold mb-1" style={{ color: "var(--color-text-base)" }}>Application Fee</h1>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
            2847 Maple Ridge Dr, Unit 4B
          </p>

          {/* Fee breakdown */}
          <div
            className="rounded-lg border mb-6"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}
          >
            <div
              className="px-5 py-4 border-b"
              style={{ borderColor: "var(--color-border)" }}
            >
              <div className="flex justify-between text-sm mb-2">
                <span style={{ color: "var(--color-text-muted)" }}>Application processing fee</span>
                <span style={{ color: "var(--color-text-base)" }}>$45.00</span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: "var(--color-text-muted)" }}>Identity & income verification</span>
                <span style={{ color: "var(--color-text-base)" }}>$5.00</span>
              </div>
            </div>
            <div className="px-5 py-4 flex justify-between font-bold">
              <span style={{ color: "var(--color-text-base)" }}>Total due today</span>
              <span style={{ color: "var(--color-primary)" }}>$50.00</span>
            </div>
          </div>

          {/* What's included */}
          <div className="mb-6">
            <p className="text-sm font-medium mb-3" style={{ color: "var(--color-text-base)" }}>What&apos;s included</p>
            <ul className="space-y-2 text-sm" style={{ color: "var(--color-text-muted)" }}>
              {[
                "Application review by the property manager",
                "Identity verification via Plaid",
                "Income verification via Plaid",
                "Secure delivery of your application to the PM",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span style={{ color: "var(--color-success)" }}>✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Refund policy */}
          <div
            className="rounded-lg border p-4 mb-6 text-sm"
            style={{ borderColor: "var(--color-border)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}
          >
            <p className="font-medium mb-1" style={{ color: "var(--color-text-base)" }}>Refund policy</p>
            Application fees are non-refundable once payment is processed, regardless of application outcome.
          </div>

          {/* Accept checkbox */}
          <label className="flex items-start gap-3 cursor-pointer mb-6">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded"
              style={{ accentColor: "var(--color-primary)" }}
            />
            <span className="text-sm" style={{ color: "var(--color-text-base)" }}>
              I understand and agree to the application fee terms above. I authorize a charge of $50.00.
            </span>
          </label>

          {accepted ? (
            <Link
              href="/application-workflow/payment"
              className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
              style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
            >
              Accept & Continue to Payment →
            </Link>
          ) : (
            <button
              disabled
              className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold cursor-not-allowed"
              style={{ background: "var(--color-border)", color: "var(--color-text-muted)" }}
            >
              Accept & Continue to Payment
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
