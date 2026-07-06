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

export default function EmailExpiredPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-lg mx-auto">
        <Stepper current={1} />

        <div
          className="rounded-xl border p-8 text-center"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <div
            className="mx-auto mb-5 h-16 w-16 rounded-full flex items-center justify-center text-3xl"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            ✉
          </div>

          <h1 className="text-xl font-bold mb-2" style={{ color: "var(--color-text-base)" }}>
            Verification Link Expired
          </h1>

          <ErrorBanner message="Your email link has expired. Verification links are valid for 24 hours." />

          <p className="text-sm mb-1" style={{ color: "var(--color-text-muted)" }}>
            We sent a verification link to
          </p>
          <p className="font-medium text-sm mb-6" style={{ color: "var(--color-text-base)" }}>
            applicant@example.com
          </p>

          <Link
            href="/application-workflow/verify"
            className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold mb-3"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            Resend a new link →
          </Link>
          <Link
            href="/application-workflow/entry"
            className="w-full text-sm py-2 flex items-center justify-center"
            style={{ color: "var(--color-primary)" }}
          >
            Use a different email address
          </Link>
        </div>
      </div>
    </main>
  )
}
