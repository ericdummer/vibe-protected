import Link from "next/link"
import Stepper from "../../_components/Stepper"

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="relative rounded-lg border mb-6 overflow-hidden" style={{ borderColor: "var(--color-danger, #dc2626)" }}>
      <div className="absolute inset-0" style={{ background: "var(--color-danger, #dc2626)", opacity: 0.08 }} />
      <div className="relative flex items-start gap-3 px-4 py-3">
        <span className="mt-0.5 shrink-0" style={{ color: "var(--color-danger, #dc2626)" }}>⚠</span>
        <p className="text-sm font-medium" style={{ color: "var(--color-danger, #dc2626)" }}>{message}</p>
      </div>
    </div>
  )
}

export default function PlaidFailedPage() {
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

          <h1 className="text-xl font-bold mb-4" style={{ color: "var(--color-text-base)" }}>
            Identity & Income Verification
          </h1>

          <ErrorBanner message="We couldn't connect to your financial institution. This may be a temporary issue on Plaid's end." />

          <div
            className="rounded-lg border p-4 mb-6 text-left"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}
          >
            <p className="text-sm font-medium mb-3" style={{ color: "var(--color-text-base)" }}>Plaid will verify</p>
            <ul className="space-y-2 text-sm" style={{ color: "var(--color-text-muted)" }}>
              {["Your government-issued ID", "Income via bank account connection or pay stubs"].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span style={{ color: "var(--color-secondary)" }}>✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <Link
            href="/application-workflow/verification"
            className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold mb-3"
            style={{ background: "var(--color-secondary)", color: "var(--color-secondary-fg)" }}
          >
            Try again →
          </Link>
          <Link
            href="/application-workflow/review"
            className="w-full flex items-center justify-center text-sm py-2"
            style={{ color: "var(--color-primary)" }}
          >
            Upload documents manually instead
          </Link>
        </div>
      </div>
    </main>
  )
}
