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

function ReviewSection({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="mb-5">
      <h2 className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "var(--color-text-muted)" }}>
        {title}
      </h2>
      <div className="rounded-lg border divide-y" style={{ borderColor: "var(--color-border)" }}>
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between px-4 py-3 text-sm" style={{ background: "var(--color-background)" }}>
            <span style={{ color: "var(--color-text-muted)" }}>{label}</span>
            <span className="font-medium text-right ml-4" style={{ color: "var(--color-text-base)" }}>{value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SubmitFailedPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-xl mx-auto">
        <Stepper current={6} />

        <h1 className="text-xl font-bold mb-1" style={{ color: "var(--color-text-base)" }}>Review Your Application</h1>
        <p className="text-sm mb-4" style={{ color: "var(--color-text-muted)" }}>
          Please confirm everything looks correct before submitting.
        </p>

        <ErrorBanner message="Submission failed due to a connection error. Your information has been saved — please try again." />

        <ReviewSection
          title="Listing"
          rows={[["Address", "2847 Maple Ridge Dr, Unit 4B"], ["Monthly rent", "$2,400"]]}
        />
        <ReviewSection
          title="Contact"
          rows={[["Full name", "Jane Smith"], ["Email", "jane@example.com"]]}
        />
        <ReviewSection
          title="Verification & Payment"
          rows={[["Identity verification", "Completed via Plaid ✓"], ["Application fee", "$50.00 paid ✓"]]}
        />

        <div
          className="rounded-lg border p-4 mb-6 text-sm"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}
        >
          By submitting, you certify that all information provided is accurate and complete to the best of your knowledge.
        </div>

        <Link
          href="/application-workflow/review"
          className="w-full flex items-center justify-center rounded-lg px-4 py-3 text-sm font-semibold mb-3"
          style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
        >
          Try submitting again →
        </Link>
        <Link
          href="/application-workflow/confirmation"
          className="w-full flex items-center justify-center text-sm py-2"
          style={{ color: "var(--color-text-muted)" }}
        >
          Save and return later
        </Link>
      </div>
    </main>
  )
}
