import Link from "next/link";
import WireframesShell from "../_components/WireframesShell";

const steps = [
  { step: 1, label: "Apply Entry Point", href: "/application-workflow/entry", description: "Listing confirmation + email entry" },
  { step: 2, label: "Email Verification Gate", href: "/application-workflow/verify", description: "Check your email holding screen + resend" },
  { step: 3, label: "Application Details Form", href: "/application-workflow/details", description: "Contact, household, residential history" },
  { step: 4, label: "Fee Terms Acceptance", href: "/application-workflow/fee-terms", description: "Application fee disclosure + acceptance" },
  { step: 5, label: "Payment", href: "/application-workflow/payment", description: "Stripe payment step" },
  { step: 6, label: "Identity & Income Verification", href: "/application-workflow/verification", description: "Plaid hand-off screen" },
  { step: 7, label: "Review & Submit", href: "/application-workflow/review", description: "Full application summary + submit" },
  { step: 8, label: "Confirmation", href: "/application-workflow/confirmation", description: "Application submitted success screen" },
];

const decisionStates = [
  { label: "Duplicate Application", href: "/application-workflow/entry/duplicate", description: "Triggered at entry when an existing application is detected for this email + listing" },
  { label: "Email Link Expired", href: "/application-workflow/verify/email-expired", description: "Triggered at verify when the 24-hour verification link has expired" },
  { label: "Payment Declined", href: "/application-workflow/payment/payment-failed", description: "Triggered at payment when the card is declined or processor returns an error" },
  { label: "Plaid Connection Failed", href: "/application-workflow/verification/plaid-failed", description: "Triggered at verification when Plaid cannot connect to the financial institution" },
  { label: "Identity Mismatch", href: "/application-workflow/verification/identity-mismatch", description: "Triggered at verification when the government ID name doesn't match the application" },
  { label: "Submission Failed", href: "/application-workflow/review/submit-failed", description: "Triggered at review when a network error prevents the final submission" },
  { label: "Session Timeout", href: "/application-workflow/details/session-timeout", description: "Cross-cutting — shown from details; can appear on any step after 30 min of inactivity" },
];

export default function ApplicationWorkflowIndex() {
  return (
    <WireframesShell>
    <main className="p-10" style={{ background: "var(--color-background)", color: "var(--color-text-base)" }}>
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-1">Rental Application Flow</h1>
        <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
          Happy path: each screen&apos;s submit button advances to the next step.
        </p>

        <div className="mb-8 flex items-center gap-4">
          <Link
            href="/application-workflow/entry"
            className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            Start full flow →
          </Link>
          <Link href="/application-workflow/flow" className="text-sm ml-auto" style={{ color: "var(--color-text-muted)" }}>
            View flow diagram →
          </Link>
        </div>

        <div className="space-y-2">
          {steps.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-4 rounded-lg border px-5 py-4 transition-colors hover:border-[var(--color-primary)]"
              style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
            >
              <div
                className="h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
              >
                {item.step}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium">{item.label}</p>
                <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>{item.description}</p>
              </div>
              <span style={{ color: "var(--color-text-muted)" }}>→</span>
            </Link>
          ))}
        </div>

        <div className="mt-10 pt-8 border-t" style={{ borderColor: "var(--color-border)" }}>
          <h2 className="text-sm font-semibold mb-1" style={{ color: "var(--color-text-base)" }}>
            Error & Decision States
          </h2>
          <p className="text-xs mb-4" style={{ color: "var(--color-text-muted)" }}>
            Modal overlays that appear when validation, payment, or connection errors force a user decision.
          </p>
          <div className="space-y-2">
            {decisionStates.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-4 rounded-lg border px-5 py-4 transition-colors hover:border-[var(--color-danger)]"
                style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
              >
                <div className="relative h-8 w-8 flex items-center justify-center text-base shrink-0 rounded-full">
                  <div className="absolute inset-0 rounded-full" style={{ background: "var(--color-danger, #dc2626)", opacity: 0.12 }} />
                  <span className="relative" style={{ color: "var(--color-danger, #dc2626)" }}>⚠</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{item.label}</p>
                  <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>{item.description}</p>
                </div>
                <span style={{ color: "var(--color-text-muted)" }}>→</span>
              </Link>
            ))}
          </div>
        </div>

      </div>
    </main>
    </WireframesShell>
  );
}
