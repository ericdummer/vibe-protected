import Link from "next/link"
import WireframesShell from "../_components/WireframesShell"

const steps = [
  { step: 1,   label: "Choose Lease Source",      href: "/online-leases/choose-source",    description: "PM picks: use built-in template or upload their own document" },
  { step: "2a", label: "Fill In Lease Details",   href: "/online-leases/template-details", description: "Template path — property, unit, dates, rent, deposit, additional terms" },
  { step: "2b", label: "Upload Lease Document",   href: "/online-leases/upload-document",  description: "Upload path — drag-and-drop PDF/DOC with property/unit context" },
  { step: 3,   label: "Select Tenant",             href: "/online-leases/select-tenant",    description: "PM searches and picks the single tenant to send the lease to" },
  { step: 4,   label: "Review & Send",             href: "/online-leases/review-send",      description: "Preview lease details, optional owner-copy checkbox, send button" },
  { step: 5,   label: "Lease Status Dashboard",   href: "/online-leases/status-dashboard", description: "PM sees all leases across properties — Draft / Sent / Signed status" },
  { step: 6,   label: "Signed Lease Detail",      href: "/online-leases/lease-detail",     description: "View a fully-executed lease, send owner copy, download" },
  { step: 7,   label: "Tenant Signing",            href: "/online-leases/tenant-signing",   description: "Tenant-facing screen (no login) — review document, type name, sign" },
]

export default function OnlineLeasesIndex() {
  return (
    <WireframesShell>
    <main className="p-10" style={{ background: "var(--color-background)", color: "var(--color-text-base)" }}>
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-1">Online Leases</h1>
        <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
          End-to-end digital lease workflow — PM drafts or uploads, selects tenant, sends for e-signature, tracks status. Tenant signs via emailed link (no account required).
        </p>

        <div className="mb-8 flex items-center gap-4">
          <Link
            href="/online-leases/choose-source"
            className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            Start PM flow →
          </Link>
          <Link
            href="/online-leases/tenant-signing"
            className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium border"
            style={{ borderColor: "var(--color-border)", color: "var(--color-text-base)", background: "var(--color-surface)" }}
          >
            Tenant signing screen →
          </Link>
          <Link href="/online-leases/flow" className="text-sm ml-auto" style={{ color: "var(--color-text-muted)" }}>
            View flow diagram →
          </Link>
        </div>

        <div className="space-y-2">
          {steps.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-4 rounded-lg border px-5 py-4 transition-colors hover:border-[var(--color-primary)]"
              style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
            >
              <div
                className="h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
              >
                {item.step}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium">{item.label}</p>
                <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>{item.description}</p>
              </div>
              <span style={{ color: "var(--color-text-muted)" }}>→</span>
            </Link>
          ))}
        </div>

      </div>
    </main>
    </WireframesShell>
  )
}
