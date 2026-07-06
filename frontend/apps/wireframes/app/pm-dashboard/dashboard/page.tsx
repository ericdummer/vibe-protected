"use client"

import { useState } from "react"
import { useTheme } from "../../style-guide/ThemeContext"
import { ThemeIcon, type IconName } from "../../style-guide/icons"

const navItems: { label: string; icon: IconName; active?: boolean }[] = [
  { label: "Home", icon: "home", active: true },
  { label: "Properties", icon: "properties" },
  { label: "Tenants", icon: "tenants" },
  { label: "Maintenance", icon: "maintenance" },
  { label: "Financials", icon: "financials" },
  { label: "Leasing", icon: "leasing" },
  { label: "CRM", icon: "crm" },
  { label: "MLS", icon: "mls" },
  { label: "Reports", icon: "reports" },
]

type Stat = {
  title: string
  value: string
  delta: string
  tint: string // theme token used to tint the card header + top border
  rows: { label: string; value: string }[]
}

const stats: Stat[] = [
  {
    title: "Monthly Revenue",
    value: "$127,450",
    delta: "+5.2% from last month",
    tint: "var(--color-accent)",
    rows: [
      { label: "Scheduled Monthly Revenue", value: "$127,450" },
      { label: "Projected Quarterly Revenue", value: "$382,350" },
      { label: "Projected Annual Revenue", value: "$1,529,400" },
    ],
  },
  {
    title: "Occupancy Rate",
    value: "94%",
    delta: "+2.1% from last month",
    tint: "var(--color-success)",
    rows: [
      { label: "Tenants Under Contract", value: "47" },
      { label: "Current Vacancies", value: "3" },
    ],
  },
  {
    title: "Active Issues",
    value: "12",
    delta: "-1 from last month",
    tint: "var(--color-danger)",
    rows: [
      { label: "Unread Issues", value: "4" },
      { label: "Maintenance Issues", value: "6" },
      { label: "Customer Issues", value: "2" },
    ],
  },
  {
    title: "Renewals Due",
    value: "8",
    delta: "+2 from last month",
    tint: "var(--color-secondary)",
    rows: [
      { label: "June Pending", value: "2" },
      { label: "July Pending", value: "3" },
      { label: "August Pending", value: "2" },
      { label: "September Pending", value: "1" },
    ],
  },
]

type Renewal = {
  address: string
  tenant: string
  leaseEnd: string
  rent: string
  status: "Pending" | "Completed"
}

const renewals: Renewal[] = [
  { address: "2014 Northnton Ave", tenant: "Alex Rivera", leaseEnd: "28/03/2022", rent: "$17,950", status: "Pending" },
  { address: "118 Oak Street", tenant: "Ilona Adlin", leaseEnd: "15/04/2022", rent: "$21,850", status: "Completed" },
  { address: "340 Maple Court", tenant: "Marcus Bell", leaseEnd: "20/04/2022", rent: "$37,450", status: "Completed" },
  { address: "55 Birch Lane", tenant: "Jonas Meyer", leaseEnd: "20/04/2022", rent: "$37,450", status: "Completed" },
  { address: "902 Cedar Ave", tenant: "Priya Nair", leaseEnd: "25/04/2022", rent: "$27,450", status: "Completed" },
  { address: "71 Elm Street", tenant: "Dana Cole", leaseEnd: "26/04/2022", rent: "$37,350", status: "Completed" },
  { address: "1420 Pine Road", tenant: "Sam Ortiz", leaseEnd: "29/07/2022", rent: "$33,350", status: "Completed" },
  { address: "88 Willow Way", tenant: "Jennifer Ross", leaseEnd: "27/04/2022", rent: "$17,500", status: "Pending" },
  { address: "233 Spruce Blvd", tenant: "Jatemi Nash", leaseEnd: "29/07/2022", rent: "$27,450", status: "Completed" },
  { address: "12 Aspen Circle", tenant: "Leah Park", leaseEnd: "02/08/2022", rent: "$24,900", status: "Pending" },
]

type Vacancy = {
  address: string
  unitType: string
  daysVacant: number
  rent: string
}

const vacancies: Vacancy[] = [
  { address: "2014 Northnton Ave", unitType: "Compact Studio", daysVacant: 47, rent: "$15,500" },
  { address: "118 Oak Street", unitType: "Unit 1", daysVacant: 15, rent: "$15,200" },
  { address: "340 Maple Court", unitType: "Unit 2", daysVacant: 7, rent: "$13,800" },
  { address: "55 Birch Lane", unitType: "Unit 3", daysVacant: 2, rent: "$15,200" },
  { address: "902 Cedar Ave", unitType: "Compact Studio", daysVacant: 9, rent: "$15,800" },
  { address: "71 Elm Street", unitType: "Unit 3", daysVacant: 10, rent: "$15,300" },
  { address: "1420 Pine Road", unitType: "Unit 5", daysVacant: 14, rent: "$15,800" },
  { address: "88 Willow Way", unitType: "Compact Studio", daysVacant: 91, rent: "$15,800" },
  { address: "233 Spruce Blvd", unitType: "Compact Studio", daysVacant: 15, rent: "$15,200" },
  { address: "12 Aspen Circle", unitType: "Unit 2", daysVacant: 5, rent: "$14,600" },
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

function StatusPill({ status }: { status: Renewal["status"] }) {
  const done = status === "Completed"
  return (
    <span
      className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{
        background: done
          ? "color-mix(in srgb, var(--color-success) 14%, var(--color-surface))"
          : "color-mix(in srgb, var(--color-accent) 16%, var(--color-surface))",
        color: done ? "var(--color-success)" : "var(--color-accent)",
      }}
    >
      {status}
    </span>
  )
}

export default function PmDashboardScreen() {
  const { theme } = useTheme()
  const mark = theme.logoIconUrl ?? theme.logoUrl
  const [navOpen, setNavOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "var(--color-background)", color: "var(--color-text-base)" }}>
      {/* Backdrop — mobile only, when the drawer is open */}
      {navOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setNavOpen(false)}
          aria-hidden
        />
      )}

      {/* Left nav — matches the approved reference: dark rail, white active pill. Static at md+, slide-in drawer below md. */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 flex flex-col border-r transition-transform duration-200 md:static md:translate-x-0 ${
          navOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ background: "var(--color-nav-bg)", borderColor: "var(--color-nav-border)" }}
      >
        {/* Brand mark */}
        <div className="flex items-center justify-between gap-2 px-6 h-[72px] border-b shrink-0" style={{ borderColor: "var(--color-nav-border)" }}>
          {mark && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mark} alt={theme.companyName} className="h-9 w-auto" />
          )}
          <button
            type="button"
            onClick={() => setNavOpen(false)}
            className="md:hidden text-lg leading-none"
            style={{ color: "var(--color-nav-fg-muted)" }}
            aria-label="Close navigation"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors"
              style={
                item.active
                  ? { background: "var(--color-nav-active-bg)", color: "var(--color-nav-active-fg)", borderRadius: "var(--radius-nav-item)" }
                  : { color: "var(--color-nav-fg-muted)", borderRadius: "var(--radius-nav-item)" }
              }
            >
              <span className="text-lg leading-none w-5 flex justify-center"><ThemeIcon name={item.icon} /></span>
              {item.label}
            </button>
          ))}
        </nav>

        {/* User + brand footer */}
        <div className="shrink-0 border-t px-3 py-3 space-y-1" style={{ borderColor: "var(--color-nav-border)" }}>
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer">
            <div
              className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
              style={{ background: "var(--color-nav-active-bg)", color: "var(--color-nav-active-fg)" }}
            >
              AJ
            </div>
            <span className="text-sm font-medium" style={{ color: "var(--color-nav-fg)" }}>Alex Johnson</span>
          </div>
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer text-sm" style={{ color: "var(--color-nav-fg-muted)" }}>
            <span className="text-lg w-5 flex justify-center"><ThemeIcon name="applications" /></span>
            Alex&apos;s To-Do&apos;s
          </div>
          <div className="mt-2 flex items-center justify-between px-3 pt-3 border-t" style={{ borderColor: "var(--color-nav-border)" }}>
            <div className="flex items-center gap-2 min-w-0">
              {mark && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mark} alt="" className="h-6 w-auto shrink-0" />
              )}
              <span className="text-xs font-bold tracking-wide truncate" style={{ color: "var(--color-nav-fg)" }}>
                {theme.companyName.toUpperCase()} PM
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0" style={{ color: "var(--color-nav-fg-muted)" }}>
              <span className="text-base"><ThemeIcon name="settings" /></span>
              <span className="text-base"><ThemeIcon name="logout" /></span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header
          className="h-[72px] shrink-0 flex items-center gap-4 px-4 md:px-8 border-b"
          style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
        >
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            className="md:hidden p-1 -ml-1"
            style={{ color: "var(--color-text-base)" }}
            aria-label="Open navigation"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="text-lg md:text-2xl" style={{ color: "var(--color-text-base)" }}>
            Welcome <span className="font-bold">Alex Johnson</span>
          </h1>
          <div className="flex-1" />
          <div
            className="hidden md:flex items-center gap-2 rounded-full px-4 py-2 w-80 border"
            style={{ background: "var(--color-background)", borderColor: "var(--color-border)" }}
          >
            <svg className="h-4 w-4 shrink-0" style={{ color: "var(--color-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search"
              className="flex-1 bg-transparent text-sm outline-none"
              style={{ color: "var(--color-text-base)" }}
            />
          </div>
          <button className="p-2" style={{ color: "var(--color-text-muted)" }} aria-label="Notifications">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-8 space-y-6">
          {/* Stat cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {stats.map((s) => (
              <div
                key={s.title}
                className="rounded-xl border overflow-hidden"
                style={{ background: "var(--color-surface)", borderColor: "var(--color-border)", borderTop: `3px solid ${s.tint}` }}
              >
                <div
                  className="px-5 py-3 text-center text-sm font-semibold"
                  style={{ background: `color-mix(in srgb, ${s.tint} 14%, var(--color-surface))`, color: "var(--color-text-base)" }}
                >
                  {s.title}
                </div>
                <div className="px-5 py-4 text-center">
                  <p className="text-4xl font-bold" style={{ color: "var(--color-text-base)" }}>{s.value}</p>
                  <p className="mt-1 text-xs font-medium" style={{ color: "var(--color-success)" }}>{s.delta}</p>
                </div>
                <div className="px-5 pb-5 space-y-1">
                  {s.rows.map((r) => (
                    <div key={r.label} className="flex items-center justify-between text-xs" style={{ color: "var(--color-text-muted)" }}>
                      <span>{r.label}:</span>
                      <span className="font-semibold" style={{ color: "var(--color-text-base)" }}>{r.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* To-Do List panel */}
          <div className="rounded-xl border overflow-hidden" style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}>
            <div
              className="flex items-center gap-3 px-6 py-3.5"
              style={{ background: "var(--color-secondary)", color: "var(--color-secondary-fg)" }}
            >
              <span className="text-lg">✓</span>
              <span className="font-semibold">Alex&apos;s To-Do List</span>
              <span className="ml-auto">⌃</span>
            </div>

            <div className="p-6 space-y-8">
              {/* Upcoming Renewals */}
              <div>
                <h2 className="text-lg font-bold mb-3" style={{ color: "var(--color-text-base)" }}>Upcoming Renewals</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr style={{ borderBottom: "2px solid var(--color-border)" }}>
                        {["Property Address", "Tenant Name", "Lease End", "Rent", "Status", "Actions"].map((h) => (
                          <th key={h} className="text-left font-semibold py-2 pr-4" style={{ color: "var(--color-text-base)" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {renewals.map((r, i) => (
                        <tr key={i} style={{ borderBottom: "1px solid var(--color-border)" }}>
                          <td className="py-2 pr-4" style={{ color: "var(--color-text-base)" }}>{r.address}</td>
                          <td className="py-2 pr-4" style={{ color: "var(--color-text-muted)" }}>{r.tenant}</td>
                          <td className="py-2 pr-4" style={{ color: "var(--color-text-muted)" }}>{r.leaseEnd}</td>
                          <td className="py-2 pr-4 font-medium" style={{ color: "var(--color-text-base)" }}>{r.rent}</td>
                          <td className="py-2 pr-4"><StatusPill status={r.status} /></td>
                          <td className="py-2 pr-4">
                            <button className="text-sm font-medium hover:underline" style={{ color: "var(--color-accent)" }}>Actions</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs" style={{ color: "var(--color-text-muted)" }}>Showing 10 of 10 renewals — All items displayed</p>
              </div>

              {/* Vacant Properties */}
              <div>
                <h2 className="text-lg font-bold mb-3" style={{ color: "var(--color-text-base)" }}>Vacant Properties</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr style={{ borderBottom: "2px solid var(--color-border)" }}>
                        {["Address", "Unit Type", "Days Vacant", "Rent", "Actions"].map((h) => (
                          <th key={h} className="text-left font-semibold py-2 pr-4" style={{ color: "var(--color-text-base)" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {vacancies.map((v, i) => (
                        <tr key={i} style={{ borderBottom: "1px solid var(--color-border)" }}>
                          <td className="py-2 pr-4" style={{ color: "var(--color-text-base)" }}>{v.address}</td>
                          <td className="py-2 pr-4" style={{ color: "var(--color-text-muted)" }}>{v.unitType}</td>
                          <td className="py-2 pr-4" style={{ color: v.daysVacant > 30 ? "var(--color-danger)" : "var(--color-text-muted)" }}>{v.daysVacant}</td>
                          <td className="py-2 pr-4 font-medium" style={{ color: "var(--color-text-base)" }}>{v.rent}</td>
                          <td className="py-2 pr-4">
                            <button className="text-sm font-medium hover:underline" style={{ color: "var(--color-accent)" }}>Actions</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs" style={{ color: "var(--color-text-muted)" }}>Showing 10 of 15 vacancies — Expand to view 5 more</p>
              </div>
            </div>
          </div>

          <Callout>
            The four KPI cards and the To-Do header all pull their accent color from theme tokens (accent, success,
            danger, secondary) rather than fixed hex, so the whole dashboard re-themes with the sidebar picker. Under
            Blue Bayoux this reproduces the approved reference; under other themes the same layout adopts that brand&apos;s palette.
          </Callout>
        </main>
      </div>
    </div>
  )
}
