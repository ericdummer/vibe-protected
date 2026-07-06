import Link from "next/link"

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-l-4 px-4 py-3 text-sm" style={{ borderColor: "var(--color-accent)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}>
      <span className="font-semibold" style={{ color: "var(--color-text-base)" }}>📝 Note: </span>
      {children}
    </div>
  )
}

type LeaseStatus = "Draft" | "Sent" | "Signed"

const leases: { property: string; tenant: string; status: LeaseStatus; detail: string; href?: string }[] = [
  { property: "123 Main St, Unit 4B", tenant: "Jordan Smith", status: "Draft",  detail: "not yet sent" },
  { property: "88 Oak Ave, Unit 2",   tenant: "Alex Rivera",  status: "Sent",   detail: "awaiting signature" },
  { property: "200 Birch Ln, Unit 1A", tenant: "Taylor Chen", status: "Signed", detail: "fully executed 06/15/2026", href: "/online-leases/lease-detail" },
]

const STATUS_STYLE: Record<LeaseStatus, { bg: string; color: string }> = {
  Draft:  { bg: "#f1f5f9", color: "#475569" },
  Sent:   { bg: "#fffbeb", color: "#b45309" },
  Signed: { bg: "#f0fdf4", color: "#15803d" },
}

export default function StatusDashboardPage() {
  return (
    <main className="min-h-screen py-10 px-4 pb-24" style={{ background: "var(--color-background)" }}>
      <div className="max-w-[440px] mx-auto">

        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
          <div className="flex items-center justify-between px-5 py-3.5 border-b" style={{ borderColor: "var(--color-border)" }}>
            <span className="text-sm font-bold" style={{ color: "var(--color-primary)" }}>≡ PM App</span>
            <div className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold" style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}>SR</div>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>Leases</h1>
              <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>All leases across your properties</p>
            </div>

            <div className="space-y-2">
              {leases.map((lease) => {
                const s = STATUS_STYLE[lease.status]
                const card = (
                  <div
                    className="rounded-xl border p-4"
                    style={{
                      borderColor: "var(--color-border)",
                      background: "var(--color-background)",
                      cursor: lease.href ? "pointer" : "default",
                    }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-semibold" style={{ color: "var(--color-text-base)" }}>{lease.property}</p>
                      <span
                        className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full"
                        style={{ background: s.bg, color: s.color }}
                      >
                        {lease.status}
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{lease.tenant} — {lease.detail}</p>
                  </div>
                )
                return lease.href ? (
                  <Link key={lease.property} href={lease.href}>{card}</Link>
                ) : (
                  <div key={lease.property}>{card}</div>
                )
              })}
            </div>

            <Callout>
              Three statuses: Draft (not sent), Sent (awaiting tenant signature), Signed (fully executed & stored). Click the &quot;Signed&quot; row to see the detail view.
            </Callout>
          </div>

          <div className="flex items-center justify-between px-5 py-4 border-t" style={{ borderColor: "var(--color-border)" }}>
            <Link href="/online-leases/review-send" className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2.5 text-sm font-semibold" style={{ borderColor: "var(--color-primary)", color: "var(--color-primary)", background: "var(--color-background)" }}>
              ← Prev
            </Link>
            <Link href="/online-leases/lease-detail" className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold" style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}>
              View Signed Lease →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
