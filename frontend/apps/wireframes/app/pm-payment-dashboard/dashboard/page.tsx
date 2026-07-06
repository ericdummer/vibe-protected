"use client"

import { useState } from "react"
import Link from "next/link"

type PaymentStatus = "card" | "ach" | "none"
type AutopayStatus = "on" | "off" | "none"

const tenants = [
  { name: "Jane Doe",    unit: "Unit 12B", property: "Maple Ridge", paymentMethod: "card" as PaymentStatus, autopay: "on" as AutopayStatus,   lastPayment: "Jun 1, 2026" },
  { name: "John Smith",  unit: "Unit 4A",  property: "Maple Ridge", paymentMethod: "ach" as PaymentStatus,  autopay: "off" as AutopayStatus,  lastPayment: "Jun 1, 2026" },
  { name: "Alex Rivera", unit: "Unit 7C",  property: "Maple Ridge", paymentMethod: "none" as PaymentStatus, autopay: "none" as AutopayStatus, lastPayment: "—" },
  { name: "Morgan Lee",  unit: "Unit 2D",  property: "Maple Ridge", paymentMethod: "card" as PaymentStatus, autopay: "on" as AutopayStatus,   lastPayment: "Jun 1, 2026" },
]

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="rounded-lg border-l-4 px-4 py-3 text-sm"
      style={{ borderColor: "var(--color-accent)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}
    >
      <span className="font-semibold" style={{ color: "var(--color-text-base)" }}>📝 Note: </span>
      {children}
    </div>
  )
}

function PaymentMethodBadge({ status }: { status: PaymentStatus }) {
  if (status === "card") return <span style={{ color: "var(--color-text-base)" }}>Card on file</span>
  if (status === "ach") return <span style={{ color: "var(--color-text-base)" }}>ACH on file</span>
  return <span className="font-medium" style={{ color: "var(--color-danger)" }}>Not set up</span>
}

function AutopayBadge({ status }: { status: AutopayStatus }) {
  if (status === "on") return (
    <span
      className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full"
      style={{ background: "color-mix(in srgb, var(--color-success) 15%, transparent)", color: "var(--color-success)" }}
    >
      On
    </span>
  )
  if (status === "off") return (
    <span
      className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full"
      style={{ background: "color-mix(in srgb, var(--color-accent) 15%, transparent)", color: "#92400e" }}
    >
      Off
    </span>
  )
  return <span style={{ color: "var(--color-text-muted)" }}>—</span>
}

export default function PmPaymentDashboardScreen() {
  const [search, setSearch] = useState("")

  const filtered = tenants.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.unit.toLowerCase().includes(search.toLowerCase())
  )

  const total = tenants.length
  const withMethod = tenants.filter((t) => t.paymentMethod !== "none").length
  const withAutopay = tenants.filter((t) => t.autopay === "on").length
  const notSetUp = tenants.filter((t) => t.paymentMethod === "none").length

  return (
    <main className="min-h-screen py-10 px-6" style={{ background: "var(--color-background)" }}>
      <div className="max-w-4xl mx-auto space-y-6">

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--color-text-base)" }}>Tenant Payment Setup</h1>
            <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>
              See which tenants have set up payments and who&apos;s on autopay.
            </p>
          </div>
          <Link
            href="/rent-collection"
            className="text-sm"
            style={{ color: "var(--color-text-muted)" }}
          >
            ← Tenant Flow
          </Link>
        </div>

        {/* Stat strip */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Total tenants",         value: total,       color: "var(--color-text-base)" },
            { label: "Payment method set up",  value: withMethod,  color: "var(--color-success)" },
            { label: "Autopay on",             value: withAutopay, color: "var(--color-success)" },
            { label: "Not set up yet",          value: notSetUp,   color: "var(--color-accent)" },
          ].map(({ label, value, color }) => (
            <div
              key={label}
              className="rounded-xl border px-5 py-4"
              style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
            >
              <p className="text-2xl font-bold" style={{ color }}>{value}</p>
              <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>{label}</p>
            </div>
          ))}
        </div>

        <Callout>
          These counts give the property manager an at-a-glance read before scrolling the full tenant list below.
        </Callout>

        {/* Search */}
        <input
          type="text"
          placeholder="Search tenants..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border px-4 py-2.5 text-sm outline-none"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)", color: "var(--color-text-base)" }}
        />

        {/* Tenant table */}
        <div
          className="rounded-xl border overflow-hidden"
          style={{ borderColor: "var(--color-border)" }}
        >
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: "var(--color-surface)", borderBottom: "1px solid var(--color-border)" }}>
                {["Tenant", "Unit / Property", "Payment Method", "Autopay", "Last Payment", "Action"].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((t, i) => (
                <tr
                  key={t.name}
                  style={{
                    borderTop: i > 0 ? "1px solid var(--color-border)" : undefined,
                    background: "var(--color-background)",
                  }}
                >
                  <td className="px-4 py-3 font-medium" style={{ color: "var(--color-text-base)" }}>{t.name}</td>
                  <td className="px-4 py-3" style={{ color: "var(--color-text-muted)" }}>
                    {t.unit} · {t.property}
                  </td>
                  <td className="px-4 py-3"><PaymentMethodBadge status={t.paymentMethod} /></td>
                  <td className="px-4 py-3"><AutopayBadge status={t.autopay} /></td>
                  <td className="px-4 py-3" style={{ color: "var(--color-text-muted)" }}>{t.lastPayment}</td>
                  <td className="px-4 py-3">
                    {t.paymentMethod === "none" ? (
                      <button
                        type="button"
                        className="text-xs font-semibold px-3 py-1 rounded-md border"
                        style={{ color: "var(--color-danger)", borderColor: "var(--color-danger)", background: "transparent" }}
                      >
                        Remind
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="text-xs font-semibold px-3 py-1 rounded-md border"
                        style={{ color: "var(--color-primary)", borderColor: "var(--color-primary)", background: "transparent" }}
                      >
                        View
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Callout>
          &quot;Not set up&quot; rows give the property manager a quick &quot;Remind&quot; action instead of &quot;View&quot; — this is the main way this screen reduces manual chasing.
        </Callout>
      </div>
    </main>
  )
}
