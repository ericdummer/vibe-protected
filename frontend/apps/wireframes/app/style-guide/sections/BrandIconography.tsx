"use client"

import { useTheme } from "../ThemeContext"
import { ICON_NAMES, ThemeIcon } from "../icons"

export default function BrandIconography() {
  const { theme } = useTheme()

  return (
    <section className="px-8 py-6">
      <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--color-text-base)", fontFamily: "var(--font-heading)" }}>
        Brand & Iconography
      </h2>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Logos */}
        <div
          className="rounded-lg border p-6 space-y-6"
          style={{ background: "var(--color-surface)", borderColor: "var(--color-border)", borderRadius: "var(--radius-lg)" }}
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "var(--color-text-muted)" }}>
              Primary Logo
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={theme.logoUrl} alt={`${theme.companyName} logo`} className="h-14 w-auto" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "var(--color-text-muted)" }}>
              Mark / Favicon
            </p>
            {theme.logoIconUrl ? (
              <div className="flex items-end gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={theme.logoIconUrl} alt={`${theme.companyName} mark`} className="h-14 w-auto" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={theme.logoIconUrl} alt="favicon size" className="h-6 w-auto" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={theme.logoIconUrl} alt="favicon size" className="h-4 w-auto" />
              </div>
            ) : (
              <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                This theme has no standalone mark — the favicon falls back to <code>{theme.favicon}</code>.
              </p>
            )}
          </div>
        </div>

        {/* Icon set */}
        <div
          className="rounded-lg border p-6"
          style={{ background: "var(--color-surface)", borderColor: "var(--color-border)", borderRadius: "var(--radius-lg)" }}
        >
          <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "var(--color-text-muted)" }}>
            Icon Set — {theme.iconSet ?? "default"}
          </p>
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
            {ICON_NAMES.map((name) => (
              <div
                key={name}
                className="flex flex-col items-center gap-1.5 rounded-md border px-2 py-3"
                style={{ borderColor: "var(--color-border)", borderRadius: "var(--radius-md)" }}
              >
                <span className="text-2xl leading-none">
                  <ThemeIcon name={name} />
                </span>
                <span className="text-[10px]" style={{ color: "var(--color-text-muted)" }}>
                  {name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
