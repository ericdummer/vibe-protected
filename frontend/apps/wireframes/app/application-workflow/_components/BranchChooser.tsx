"use client"

import { useState } from "react"
import Link from "next/link"

type Path = { label: string; href: string }

type BranchChooserProps = {
  label: string
  className?: string
  style?: React.CSSProperties
  happyPath: Path
  errorPaths: Path[]
}

export function BranchChooser({ label, className, style, happyPath, errorPaths }: BranchChooserProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className} style={style}>
        {label}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center px-4"
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          <div
            className="w-full max-w-sm rounded-xl shadow-2xl"
            style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-6 pt-5 pb-4 border-b"
              style={{ borderColor: "var(--color-border)" }}
            >
              <div>
                <h2 className="font-semibold text-base" style={{ color: "var(--color-text-base)" }}>
                  Where to next?
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
                  Choose a path to explore
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-lg leading-none hover:opacity-60 transition-opacity"
                style={{ color: "var(--color-text-muted)" }}
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-5">
              {/* Happy path */}
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-widest mb-2"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  Happy path
                </p>
                <Link
                  href={happyPath.href}
                  className="w-full flex items-center justify-between rounded-lg px-4 py-3 text-sm font-medium"
                  style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
                >
                  <span>{happyPath.label}</span>
                  <span>→</span>
                </Link>
              </div>

              {/* Error paths */}
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-widest mb-2"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  Error paths
                </p>
                <div className="space-y-2">
                  {errorPaths.map((path, i) => (
                    <Link
                      key={i}
                      href={path.href}
                      className="w-full flex items-center justify-between rounded-lg px-4 py-3 text-sm font-medium"
                      style={{
                        background: "var(--color-background)",
                        color: "var(--color-danger, #dc2626)",
                        border: "1px solid var(--color-danger, #dc2626)",
                      }}
                    >
                      <span>{path.label}</span>
                      <span>→</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
