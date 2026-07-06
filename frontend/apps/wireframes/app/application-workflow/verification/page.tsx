import Stepper from "../_components/Stepper";
import { BranchChooser } from "../_components/BranchChooser";

export default function VerificationPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-lg mx-auto">
        <Stepper current={5} />

        <div
          className="rounded-xl border p-8 text-center"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <div
            className="mx-auto mb-5 h-16 w-16 rounded-full flex items-center justify-center text-2xl"
            style={{ background: "var(--color-secondary)", color: "var(--color-secondary-fg)" }}
          >
            🔐
          </div>

          <h1 className="text-xl font-bold mb-2" style={{ color: "var(--color-text-base)" }}>
            Identity & Income Verification
          </h1>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
            We partner with Plaid to securely verify your identity and income. This takes 2–5 minutes.
          </p>

          {/* What Plaid checks */}
          <div
            className="rounded-lg border p-4 mb-6 text-left"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}
          >
            <p className="text-sm font-medium mb-3" style={{ color: "var(--color-text-base)" }}>Plaid will verify</p>
            <ul className="space-y-2 text-sm" style={{ color: "var(--color-text-muted)" }}>
              {[
                "Your government-issued ID",
                "Income via bank account connection or pay stubs",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span style={{ color: "var(--color-secondary)" }}>✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Pre-filled note */}
          <div
            className="rounded-lg border p-3 mb-6 text-sm text-left"
            style={{ borderColor: "var(--color-border)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}
          >
            <span style={{ color: "var(--color-text-base)" }}>Your name and contact info will be pre-filled</span> so you don&apos;t have to re-enter what you already provided.
          </div>

          {/* Privacy note */}
          <p className="text-xs mb-6" style={{ color: "var(--color-text-muted)" }}>
            Best Renter does not store your SSN, government ID, or financial data. That information flows through Plaid only.
          </p>

          <BranchChooser
            label="Continue to Plaid →"
            className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold mb-3"
            style={{ background: "var(--color-secondary)", color: "var(--color-secondary-fg)" }}
            happyPath={{ label: "Verification complete — review & submit", href: "/application-workflow/review" }}
            errorPaths={[
              { label: "Plaid connection failed", href: "/application-workflow/verification/plaid-failed" },
              { label: "Identity mismatch detected", href: "/application-workflow/verification/identity-mismatch" },
            ]}
          />

          <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
            You&apos;ll return here automatically when verification is complete.
          </p>
        </div>
      </div>
    </main>
  );
}
