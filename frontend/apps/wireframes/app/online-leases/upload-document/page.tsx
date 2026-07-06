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

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text-base)" }}>{label}</label>
      <div className="rounded-lg border px-3 py-2.5 text-sm" style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-muted)" }}>
        {value}
      </div>
    </div>
  )
}

export default function UploadDocumentPage() {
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
              <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>Upload Lease Document</h1>
              <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>123 Main St, Unit 4B</p>
            </div>

            {/* Upload area */}
            <div
              className="rounded-xl border-2 border-dashed py-10 px-6 text-center"
              style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}
            >
              <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>↑ Drag file here or click to browse</p>
              <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>PDF, DOC up to 10MB</p>
            </div>

            {/* Uploaded file chip */}
            <div
              className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-base)" }}
            >
              📄 lease-4B-smith.pdf
              <span className="ml-1 cursor-pointer" style={{ color: "var(--color-danger)" }}>✕</span>
            </div>

            <Field label="Property" value="123 Main St" />
            <Field label="Unit" value="4B" />

            <Callout>
              Accepted file type(s) TBD (e.g. PDF, Word) — flagged as an open question in the PRD. File format handling isn&apos;t fully scoped yet.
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
