import Link from "next/link"

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-l-4 px-4 py-3 text-sm" style={{ borderColor: "var(--color-accent)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}>
      <span className="font-semibold" style={{ color: "var(--color-text-base)" }}>📝 Note: </span>
      {children}
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border px-4 py-3" style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}>
      <p className="text-[10px] font-bold uppercase tracking-wide mb-0.5" style={{ color: "var(--color-text-muted)" }}>{label}</p>
      <p className="text-sm font-medium" style={{ color: "var(--color-text-base)" }}>{value}</p>
    </div>
  )
}

export default function LeaseDetailPage() {
  return (
    <main className="min-h-screen py-10 px-4 pb-24" style={{ background: "var(--color-background)" }}>
      <div className="max-w-[440px] mx-auto">

        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
          <div className="flex items-center justify-between px-5 py-3.5 border-b" style={{ borderColor: "var(--color-border)" }}>
            <Link href="/online-leases/status-dashboard" className="text-xs" style={{ color: "var(--color-text-muted)" }}>← Back</Link>
            <span className="text-sm font-bold" style={{ color: "var(--color-primary)" }}>PM App</span>
            <div className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold" style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}>SR</div>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>200 Birch Ln, Unit 1A</h1>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full"
                  style={{ background: "#f0fdf4", color: "#15803d" }}
                >
                  Signed
                </span>
                <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>Fully executed 06/15/2026</span>
              </div>
            </div>

            {/* Signed document preview */}
            <div
              className="rounded-xl border-2 border-dashed flex items-center justify-center h-36 text-sm"
              style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-muted)" }}
            >
              SIGNED LEASE DOCUMENT
            </div>

            <div className="space-y-2">
              <SummaryRow label="Tenant Signature" value="Taylor Chen — signed 06/15/2026, 4:12 PM" />
              <SummaryRow label="Owner Copy" value="Not yet sent" />
            </div>

            <div className="space-y-2">
              <button
                type="button"
                className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
                style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
              >
                Send Copy to Owner
              </button>
              <button
                type="button"
                className="w-full flex items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-semibold"
                style={{ borderColor: "var(--color-primary)", color: "var(--color-primary)", background: "var(--color-background)" }}
              >
                Download Signed Lease
              </button>
            </div>

            <Callout>
              Owner never signs — this button just emails them a copy of the already-signed lease for their records. Optional and can be triggered any time after signing.
            </Callout>
          </div>

          <div className="flex items-center justify-between px-5 py-4 border-t" style={{ borderColor: "var(--color-border)" }}>
            <Link href="/online-leases/status-dashboard" className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2.5 text-sm font-semibold" style={{ borderColor: "var(--color-primary)", color: "var(--color-primary)", background: "var(--color-background)" }}>
              ← Prev
            </Link>
            <span />
          </div>
        </div>
      </div>
    </main>
  )
}
