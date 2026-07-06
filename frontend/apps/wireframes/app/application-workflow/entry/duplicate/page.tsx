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

export default function DuplicateApplicationPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-lg mx-auto">
        <Stepper current={0} />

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
            <p className="font-semibold text-lg" style={{ color: "var(--color-text-base)" }}>
              2847 Maple Ridge Dr, Unit 4B
            </p>
            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Denver, CO 80203</p>
          </div>
        </div>

        <div
          className="rounded-xl border p-6"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <ErrorBanner message="We found an existing application for applicant@example.com on this listing." />

          <h1 className="text-xl font-bold mb-1" style={{ color: "var(--color-text-base)" }}>
            Application Already Started
          </h1>
          <p className="text-sm mb-5" style={{ color: "var(--color-text-muted)" }}>
            What would you like to do?
          </p>

          <Link
            href="/application-workflow/review"
            className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold mb-3"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            View existing application →
          </Link>
          <Link
            href="/application-workflow/entry"
            className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium"
            style={{ background: "var(--color-background)", color: "var(--color-text-base)", border: "1px solid var(--color-border)" }}
          >
            Start a new application
          </Link>
        </div>
      </div>
    </main>
  )
}
