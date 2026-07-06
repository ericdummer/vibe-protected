"use client";

import { useState } from "react";
import Stepper from "../_components/Stepper";
import { BranchChooser } from "../_components/BranchChooser";

export default function EntryPage() {
  const [email, setEmail] = useState("");

  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-lg mx-auto">
        <Stepper current={0} />

        {/* Listing card */}
        <div
          className="rounded-xl border overflow-hidden mb-8"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <div
            className="h-36 flex items-center justify-center text-sm font-medium"
            style={{ background: "var(--color-border)", color: "var(--color-text-muted)" }}
          >
            [ Listing Photo ]
          </div>
          <div className="px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-lg" style={{ color: "var(--color-text-base)" }}>
                  2847 Maple Ridge Dr, Unit 4B
                </p>
                <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Denver, CO 80203</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-xl" style={{ color: "var(--color-primary)" }}>$2,400</p>
                <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>/month</p>
              </div>
            </div>
            <div className="flex items-center gap-4 mt-3 text-sm" style={{ color: "var(--color-text-muted)" }}>
              <span>2 bd</span>
              <span>·</span>
              <span>1 ba</span>
              <span>·</span>
              <span>850 sqft</span>
            </div>
            <div className="mt-3">
              <span
                className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full"
                style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-text-muted)" }}
              >
                via Zillow
              </span>
            </div>
          </div>
        </div>

        {/* Email form */}
        <div
          className="rounded-xl border p-6"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <h1 className="text-xl font-bold mb-1" style={{ color: "var(--color-text-base)" }}>
            Apply for this rental
          </h1>
          <p className="text-sm mb-5" style={{ color: "var(--color-text-muted)" }}>
            Enter your email to get started. We&apos;ll send a verification link before you continue.
          </p>

          <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text-base)" }}>
            Email address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-base)" }}
          />

          <BranchChooser
            label="Continue →"
            className="mt-4 w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
            happyPath={{ label: "Email sent — verify your address", href: "/application-workflow/verify" }}
            errorPaths={[
              { label: "Duplicate application detected", href: "/application-workflow/entry/duplicate" },
            ]}
          />
        </div>

        <p className="text-xs text-center mt-4" style={{ color: "var(--color-text-muted)" }}>
          By continuing you agree to Best Renter&apos;s Terms of Service and Privacy Policy.
        </p>
      </div>
    </main>
  );
}
