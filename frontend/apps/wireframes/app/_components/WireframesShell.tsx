"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { flows, ALL_PERSONAS, PERSONA_META, type Persona } from "../_lib/flows"
import { useTheme } from "../style-guide/ThemeContext"
import { themes } from "../style-guide/themes/bestrenter"

function PersonaPill({ persona, small }: { persona: Persona; small?: boolean }) {
  const meta = PERSONA_META[persona]
  return (
    <span
      className="shrink-0 rounded-full font-medium whitespace-nowrap"
      style={{
        background: meta.bg,
        color: meta.color,
        fontSize: small ? "9px" : "10px",
        padding: small ? "1px 5px" : "2px 7px",
      }}
    >
      {meta.label}
    </span>
  )
}

export default function WireframesShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [search, setSearch] = useState("")
  const [activePersonas, setActivePersonas] = useState<Set<Persona>>(new Set())
  const [navOpen, setNavOpen] = useState(false)
  const { themeName, setThemeName } = useTheme()

  function togglePersona(p: Persona) {
    setActivePersonas((prev) => {
      const next = new Set(prev)
      if (next.has(p)) next.delete(p)
      else next.add(p)
      return next
    })
  }

  const filtered = flows.filter((f) => {
    const matchesSearch =
      f.label.toLowerCase().includes(search.toLowerCase()) ||
      f.description.toLowerCase().includes(search.toLowerCase())
    const matchesPersona = activePersonas.size === 0 || activePersonas.has(f.persona)
    return matchesSearch && matchesPersona
  })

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

      {/* Left sidebar — static rail at md+, slide-in drawer below md */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[85vw] max-w-[320px] shrink-0 flex flex-col border-r overflow-y-auto transition-transform duration-200 md:static md:w-[358px] md:max-w-none md:translate-x-0 ${
          navOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
      >
        {/* Wordmark */}
        <div className="px-4 py-5 border-b shrink-0 flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
          <Link href="/" onClick={() => setNavOpen(false)} className="text-sm font-bold tracking-tight" style={{ color: "var(--color-text-base)" }}>
            Wireframes
          </Link>
          <button
            type="button"
            onClick={() => setNavOpen(false)}
            className="md:hidden text-lg leading-none"
            style={{ color: "var(--color-text-muted)" }}
            aria-label="Close navigation"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {/* Style Guide */}
          <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--color-text-muted)" }}>
            Design System
          </p>
          <Link
            href="/style-guide"
            onClick={() => setNavOpen(false)}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors"
            style={{
              background: pathname === "/style-guide" ? "var(--color-primary)" : "transparent",
              color: pathname === "/style-guide" ? "var(--color-primary-fg)" : "var(--color-text-base)",
            }}
          >
            Style Guide
          </Link>

          {/* Flows */}
          <div className="pt-4">
            <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--color-text-muted)" }}>
              Flows
            </p>

            {/* Persona filter */}
            <div className="mb-2 flex flex-wrap gap-1 px-1">
              {ALL_PERSONAS.map((p) => {
                const meta = PERSONA_META[p]
                const active = activePersonas.has(p)
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePersona(p)}
                    className="rounded-full text-[10px] font-medium transition-colors"
                    style={{
                      padding: "2px 7px",
                      background: active ? meta.bg : "transparent",
                      color: active ? meta.color : "var(--color-text-muted)",
                      border: `1px solid ${active ? meta.color : "var(--color-border)"}`,
                    }}
                  >
                    {meta.label}
                  </button>
                )
              })}
              {activePersonas.size > 0 && (
                <button
                  type="button"
                  onClick={() => setActivePersonas(new Set())}
                  className="rounded-full text-[10px] font-medium transition-colors"
                  style={{
                    padding: "2px 7px",
                    background: "transparent",
                    color: "var(--color-text-muted)",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  ✕ Clear
                </button>
              )}
            </div>

            {/* Search */}
            <div className="relative mb-2">
              <input
                type="text"
                placeholder="Search flows…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-md px-2.5 py-1.5 text-xs outline-none focus:ring-1"
                style={{
                  background: "var(--color-background)",
                  border: "1px solid var(--color-border)",
                  color: "var(--color-text-base)",
                }}
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  ✕
                </button>
              )}
            </div>

            {/* Flow list */}
            <div className="space-y-0.5">
              {filtered.length === 0 && (
                <p className="px-2 py-2 text-xs" style={{ color: "var(--color-text-muted)" }}>
                  No flows match.
                </p>
              )}
              {filtered.map((flow) => {
                const active = pathname.startsWith(flow.screensHref)
                return (
                  <Link
                    key={flow.href}
                    href={flow.href}
                    onClick={() => setNavOpen(false)}
                    className="flex items-center justify-between gap-1.5 rounded-md px-2 py-1.5 text-sm transition-colors"
                    style={{
                      background: active ? "var(--color-primary)" : "transparent",
                      color: active ? "var(--color-primary-fg)" : "var(--color-text-base)",
                    }}
                  >
                    <span className="truncate">{flow.label}</span>
                    <PersonaPill persona={flow.persona} small />
                  </Link>
                )
              })}
            </div>
          </div>
        </nav>

        {/* Theme picker — extra bottom padding keeps it clear of the Next.js dev toolbar */}
        <div className="shrink-0 px-3 pt-3 pb-16 border-t" style={{ borderColor: "var(--color-border)" }}>
          <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--color-text-muted)" }}>
            Theme
          </p>
          <select
            value={themeName}
            onChange={(e) => setThemeName(e.target.value)}
            className="w-full rounded-md px-2.5 py-1.5 text-xs outline-none focus:ring-1 cursor-pointer"
            style={{
              background: "var(--color-background)",
              border: "1px solid var(--color-border)",
              color: "var(--color-text-base)",
            }}
          >
            {Object.keys(themes).map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile top bar — hosts the hamburger below md */}
        <header
          className="md:hidden flex items-center gap-3 px-4 h-14 border-b shrink-0"
          style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
        >
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation"
            style={{ color: "var(--color-text-base)" }}
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="text-sm font-bold tracking-tight" style={{ color: "var(--color-text-base)" }}>
            Wireframes
          </span>
        </header>

        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
