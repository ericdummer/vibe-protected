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

export default function SessionTimeoutPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-xl mx-auto">
        <Stepper current={2} />

        <h1 className="text-xl font-bold mb-1" style={{ color: "var(--color-text-base)" }}>Application Details</h1>
        <p className="text-sm mb-4" style={{ color: "var(--color-text-muted)" }}>
          2847 Maple Ridge Dr, Unit 4B · $2,400/mo
        </p>

        <ErrorBanner message="Your session expired after 30 minutes of inactivity. Your progress has been saved as a draft." />

        <div
          className="rounded-xl border p-6"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <h2
            className="text-xs font-bold uppercase tracking-widest pt-1 pb-3 border-b mb-4"
            style={{ color: "var(--color-text-muted)", borderColor: "var(--color-border)" }}
          >
            Contact
          </h2>
          <div className="grid grid-cols-2 gap-3 mb-3 opacity-50">
            {["First name", "Last name", "Phone", "Email"].map((label) => (
              <div key={label}>
                <p className="text-sm font-medium mb-1" style={{ color: "var(--color-text-base)" }}>{label}</p>
                <div
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                  style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-muted)" }}
                >
                  &nbsp;
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t flex flex-col gap-3" style={{ borderColor: "var(--color-border)" }}>
            <Link
              href="/application-workflow/details"
              className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
              style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
            >
              Resume my application →
            </Link>
            <Link
              href="/application-workflow/entry"
              className="w-full flex items-center justify-center text-sm py-2"
              style={{ color: "var(--color-text-muted)" }}
            >
              Start over
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
