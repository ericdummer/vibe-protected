import Link from "next/link"
import Stepper from "../../_components/Stepper"

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="relative rounded-lg border mb-5 overflow-hidden" style={{ borderColor: "var(--color-danger, #dc2626)" }}>
      <div className="absolute inset-0" style={{ background: "var(--color-danger, #dc2626)", opacity: 0.08 }} />
      <div className="relative flex items-start gap-3 px-4 py-3">
        <span className="mt-0.5 shrink-0" style={{ color: "var(--color-danger, #dc2626)" }}>⚠</span>
        <p className="text-sm font-medium" style={{ color: "var(--color-danger, #dc2626)" }}>{message}</p>
      </div>
    </div>
  )
}

export default function PaymentFailedPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-lg mx-auto">
        <Stepper current={4} />

        <div
          className="rounded-xl border p-6"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>Payment</h1>
            <div className="text-right">
              <p className="text-2xl font-bold" style={{ color: "var(--color-primary)" }}>$50.00</p>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Application fee</p>
            </div>
          </div>

          <ErrorBanner message="Your card ending in 4242 was declined. Please check your details or try a different card." />

          <div
            className="rounded-lg border p-4 mb-6"
            style={{ borderColor: "var(--color-danger, #dc2626)", background: "var(--color-background)" }}
          >
            <p className="text-sm font-medium mb-1.5" style={{ color: "var(--color-text-base)" }}>Card number</p>
            <div
              className="rounded border px-3 py-2.5 text-sm flex items-center justify-between mb-3"
              style={{ borderColor: "var(--color-danger, #dc2626)", color: "var(--color-text-muted)" }}
            >
              <span>4242 4242 4242 4242</span>
              <span>💳</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-sm font-medium mb-1.5" style={{ color: "var(--color-text-base)" }}>Expiry</p>
                <div
                  className="rounded border px-3 py-2.5 text-sm"
                  style={{ borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}
                >
                  MM / YY
                </div>
              </div>
              <div>
                <p className="text-sm font-medium mb-1.5" style={{ color: "var(--color-text-base)" }}>CVC</p>
                <div
                  className="rounded border px-3 py-2.5 text-sm"
                  style={{ borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}
                >
                  •••
                </div>
              </div>
            </div>
          </div>

          <Link
            href="/application-workflow/payment"
            className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold mb-3"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            Try a different card →
          </Link>
          <Link
            href="/application-workflow/entry"
            className="w-full flex items-center justify-center text-sm py-2"
            style={{ color: "var(--color-text-muted)" }}
          >
            Cancel application
          </Link>
        </div>
      </div>
    </main>
  )
}
