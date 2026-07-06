import Link from "next/link";
import WireframesShell from "../_components/WireframesShell";

const steps = [
  { step: 1, label: "Add Payment Method", href: "/rent-collection/add-payment-method", description: "Tenant selects card, ACH, or other and enters payment details" },
  { step: 2, label: "Autopay Setup", href: "/rent-collection/autopay-setup", description: "Tenant toggles automatic payments on/off and reviews reminder alerts" },
  { step: 3, label: "Confirmation", href: "/rent-collection/confirmation", description: "Summary screen confirming payment method and autopay status are saved" },
];

export default function RentCollectionIndex() {
  return (
    <WireframesShell>
    <main className="p-10" style={{ background: "var(--color-background)", color: "var(--color-text-base)" }}>
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-1">Rent Collection — Tenant Setup</h1>
        <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
          3-screen tenant onboarding after acceptance — add a payment method, configure autopay, confirm.
        </p>

        <div className="mb-8 flex items-center gap-4">
          <Link
            href="/rent-collection/add-payment-method"
            className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            Start full flow →
          </Link>
          <Link
            href="/pm-payment-dashboard"
            className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium border"
            style={{ borderColor: "var(--color-border)", color: "var(--color-text-base)", background: "var(--color-surface)" }}
          >
            PM Dashboard →
          </Link>
          <Link href="/rent-collection/flow" className="text-sm ml-auto" style={{ color: "var(--color-text-muted)" }}>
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
  );
}
