import Link from "next/link"
import Stepper from "../../application-workflow/_components/Stepper"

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

export default function ConfirmationPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-sm mx-auto">
        <Stepper current={2} steps={RC_STEPS} />

        <div
          className="rounded-xl border p-6 space-y-5"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          {/* Success icon */}
          <div className="flex flex-col items-center text-center pt-2 pb-1">
            <div
              className="h-16 w-16 rounded-full flex items-center justify-center text-3xl mb-4"
              style={{ background: "color-mix(in srgb, var(--color-success) 15%, transparent)", color: "var(--color-success)" }}
            >
              ✓
            </div>
            <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>You&apos;re All Set!</h1>
            <p className="text-sm mt-1" style={{ color: "var(--color-text-muted)" }}>
              Your payment method and autopay preferences have been saved.
            </p>
          </div>

          {/* Summary card */}
          <div
            className="rounded-lg border divide-y text-sm"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}
          >
            <div className="flex items-center justify-between px-4 py-3" style={{ borderColor: "var(--color-border)" }}>
              <span style={{ color: "var(--color-text-muted)" }}>Payment method</span>
              <span className="font-medium" style={{ color: "var(--color-text-base)" }}>Card ending 4242</span>
            </div>
            <div className="flex items-center justify-between px-4 py-3" style={{ borderColor: "var(--color-border)" }}>
              <span style={{ color: "var(--color-text-muted)" }}>Autopay</span>
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: "color-mix(in srgb, var(--color-success) 15%, transparent)", color: "var(--color-success)" }}
              >
                ✓ On
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3" style={{ borderColor: "var(--color-border)" }}>
              <span style={{ color: "var(--color-text-muted)" }}>Next charge</span>
              <span className="font-medium" style={{ color: "var(--color-text-base)" }}>1st of next month</span>
            </div>
          </div>

          <Callout>
            This status (payment method + autopay on/off) is what the property manager sees on their dashboard — see the PM Dashboard wireframe at /pm-payment-dashboard/dashboard.
          </Callout>

          <Link
            href="/rent-collection"
            className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            Done
          </Link>
        </div>
      </div>
    </main>
  )
}
