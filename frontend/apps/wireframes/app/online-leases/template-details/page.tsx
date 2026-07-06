import Link from "next/link"
import Stepper from "../../application-workflow/_components/Stepper"

const PM_STEPS = [
  { label: "Source" },
  { label: "Details" },
  { label: "Tenant" },
  { label: "Send" },
]

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-l-4 px-4 py-3 text-sm" style={{ borderColor: "var(--color-accent)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}>
      <span className="font-semibold" style={{ color: "var(--color-text-base)" }}>📝 Note: </span>
      {children}
    </div>
  )
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text-base)" }}>{label}</label>
      <div
        className={`rounded-lg border px-3 py-2.5 text-sm${mono ? " font-mono" : ""}`}
        style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-muted)" }}
      >
        {value}
      </div>
    </div>
  )
}

export default function TemplateDetailsPage() {
  return (
    <main className="min-h-screen py-10 px-4 pb-24" style={{ background: "var(--color-background)" }}>
      <div className="max-w-[440px] mx-auto">
        <Stepper current={1} steps={PM_STEPS} />

        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
          <div className="flex items-center justify-between px-5 py-3.5 border-b" style={{ borderColor: "var(--color-border)" }}>
            <Link href="/online-leases/choose-source" className="text-xs" style={{ color: "var(--color-text-muted)" }}>← Back</Link>
            <span className="text-sm font-bold" style={{ color: "var(--color-primary)" }}>PM App</span>
            <div className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold" style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}>SR</div>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>Fill In Lease Details</h1>
              <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>Using: Standard Lease Template</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Property" value="123 Main St" />
              <Field label="Unit" value="4B" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Lease Start Date" value="08/01/2026" />
              <Field label="Lease End Date" value="07/31/2027" />
            </div>
            <Field label="Monthly Rent" value="$1,850.00" mono />
            <Field label="Security Deposit" value="$1,850.00" mono />

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text-base)" }}>Additional Terms (optional)</label>
              <div
                className="rounded-lg border px-3 py-2.5 text-sm min-h-[56px]"
                style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-muted)" }}
              >
                Free text area for any extra clauses…
              </div>
            </div>

            <Callout>
              Fields here map directly into the single built-in template. Property/unit is pre-filled from existing listing data.
            </Callout>
          </div>

          <div className="flex items-center justify-between px-5 py-4 border-t" style={{ borderColor: "var(--color-border)" }}>
            <Link href="/online-leases/choose-source" className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2.5 text-sm font-semibold" style={{ borderColor: "var(--color-primary)", color: "var(--color-primary)", background: "var(--color-background)" }}>
              ← Prev
            </Link>
            <Link href="/online-leases/select-tenant" className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold" style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}>
              Next →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
