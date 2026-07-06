import Link from "next/link"
import WireframesShell from "../_components/WireframesShell"

const steps = [
  {
    step: 1,
    label: "Payment Dashboard",
    href: "/pm-payment-dashboard/dashboard",
    description: "Property manager view — tenant payment method and autopay status at a glance",
  },
]

export default function PmPaymentDashboardIndex() {
  return (
    <WireframesShell>
    <main className="p-10" style={{ background: "var(--color-background)", color: "var(--color-text-base)" }}>
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-1">Rent Collection — PM Dashboard</h1>
        <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
          Property manager view of tenant payment setup status across the portfolio.
        </p>

        <div className="mb-8 flex items-center gap-4">
          <Link
            href="/pm-payment-dashboard/dashboard"
            className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            View Dashboard →
          </Link>
          <Link
            href="/rent-collection"
            className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium border"
            style={{ borderColor: "var(--color-border)", color: "var(--color-text-base)", background: "var(--color-surface)" }}
          >
            ← Tenant Flow
          </Link>
          <Link href="/pm-payment-dashboard/flow" className="text-sm ml-auto" style={{ color: "var(--color-text-muted)" }}>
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
