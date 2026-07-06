"use client"

import { useState } from "react"
import Link from "next/link"
import Stepper from "../../application-workflow/_components/Stepper"

const PM_STEPS = [
  { label: "Source" },
  { label: "Details" },
  { label: "Tenant" },
  { label: "Send" },
]

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-l-4 px-4 py-3 text-sm" style={{ borderColor: "var(--color-accent)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}>
      <span className="font-semibold" style={{ color: "var(--color-text-base)" }}>📝 Note: </span>
      {children}
    </div>
  )
}

function AppTopbar({ backHref, backLabel }: { backHref?: string; backLabel?: string }) {
  return (
    <div className="flex items-center justify-between px-5 py-3.5 border-b" style={{ borderColor: "var(--color-border)" }}>
      {backHref ? (
        <Link href={backHref} className="text-xs" style={{ color: "var(--color-text-muted)" }}>← {backLabel ?? "Back"}</Link>
      ) : <span />}
      <span className="text-sm font-bold" style={{ color: "var(--color-primary)" }}>PM App</span>
      <div className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold" style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}>SR</div>
    </div>
  )
}

type LeaseSource = "template" | "upload"

export default function ChooseSourcePage() {
  const [source, setSource] = useState<LeaseSource>("template")

  const nextHref = source === "template" ? "/online-leases/template-details" : "/online-leases/upload-document"

  return (
    <main className="min-h-screen py-10 px-4 pb-24" style={{ background: "var(--color-background)" }}>
      <div className="max-w-[440px] mx-auto">
        <Stepper current={0} steps={PM_STEPS} />

        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
          <AppTopbar backHref="/online-leases" backLabel="Leases" />

          <div className="p-5 space-y-4">
            <div>
              <h1 className="text-xl font-bold" style={{ color: "var(--color-text-base)" }}>New Lease</h1>
              <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>123 Main St, Unit 4B</p>
            </div>

            {/* Source choice cards */}
            <div className="space-y-3">
              {([
                { value: "template", title: "Use Built-In Template", desc: "Start from the standard lease template and fill in the details." },
                { value: "upload",   title: "Upload My Own Document", desc: "Already have a lease document? Upload it directly instead." },
              ] as { value: LeaseSource; title: string; desc: string }[]).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSource(opt.value)}
                  className="w-full text-left rounded-xl border p-4 transition-colors"
                  style={{
                    borderColor: source === opt.value ? "var(--color-primary)" : "var(--color-border)",
                    borderWidth: source === opt.value ? "2px" : "1px",
                    background: source === opt.value ? "color-mix(in srgb, var(--color-primary) 6%, var(--color-background))" : "var(--color-background)",
                  }}
                >
                  <p className="text-sm font-semibold" style={{ color: "var(--color-text-base)" }}>
                    {source === opt.value ? "● " : "○ "}{opt.title}
                  </p>
                  <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>{opt.desc}</p>
                </button>
              ))}
            </div>

            <Callout>
              Only one template exists for now — more may be added later. This choice determines the next step: template fills form fields, upload accepts a file.
            </Callout>
          </div>

          <div className="flex items-center justify-end px-5 py-4 border-t" style={{ borderColor: "var(--color-border)" }}>
            <Link
              href={nextHref}
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold"
              style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
            >
              Next →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
