"use client";

import Stepper from "../_components/Stepper";
import { BranchChooser } from "../_components/BranchChooser";

function SectionHeading({ label }: { label: string }) {
  return (
    <h2
      className="text-xs font-bold uppercase tracking-widest pt-6 pb-3 border-b mb-4"
      style={{ color: "var(--color-text-muted)", borderColor: "var(--color-border)" }}
    >
      {label}
    </h2>
  );
}

function Field({ label, placeholder, type = "text", required = true, hint }: {
  label: string; placeholder: string; type?: string; required?: boolean; hint?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text-base)" }}>
        {label} {required && <span style={{ color: "var(--color-danger)" }}>*</span>}
      </label>
      {hint && <p className="text-xs mb-1" style={{ color: "var(--color-text-muted)" }}>{hint}</p>}
      <input
        type={type}
        placeholder={placeholder}
        className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
        style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-base)" }}
      />
    </div>
  );
}

export default function DetailsPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-xl mx-auto">
        <Stepper current={2} />

        <h1 className="text-xl font-bold mb-1" style={{ color: "var(--color-text-base)" }}>Application Details</h1>
        <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
          2847 Maple Ridge Dr, Unit 4B · $2,400/mo
        </p>

        <div
          className="rounded-xl border p-6"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          {/* Contact */}
          <SectionHeading label="Contact" />
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Field label="First name" placeholder="Jane" />
            <Field label="Last name" placeholder="Smith" />
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Field label="Phone" placeholder="(303) 555-0100" type="tel" />
            <Field label="Email" placeholder="jane@example.com" type="email" />
          </div>
          <Field label="Current address" placeholder="123 Current St, City, ST 00000" />

          {/* Household */}
          <SectionHeading label="Household" />
          <Field label="Move-in date" placeholder="" type="date" />
          <div className="mt-3">
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--color-text-base)" }}>
              Occupants <span style={{ color: "var(--color-danger)" }}>*</span>
            </label>
            <div
              className="rounded-lg border divide-y text-sm"
              style={{ borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}
            >
              <div className="px-4 py-3 flex justify-between items-center" style={{ background: "var(--color-background)" }}>
                <span style={{ color: "var(--color-text-base)" }}>Jane Smith (applicant)</span>
                <span className="text-xs px-2 py-0.5 rounded" style={{ background: "var(--color-border)" }}>Lease signer</span>
              </div>
              <div className="px-4 py-3 flex justify-between items-center" style={{ background: "var(--color-background)" }}>
                <span style={{ color: "var(--color-text-muted)" }}>+ Add occupant</span>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--color-text-base)" }}>
              Pets
            </label>
            <div
              className="rounded-lg border px-4 py-3 text-sm flex justify-between items-center"
              style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-muted)" }}
            >
              <span>No pets</span>
              <button className="text-xs font-medium" style={{ color: "var(--color-primary)" }}>+ Add pet</button>
            </div>
          </div>

          {/* Residential History */}
          <SectionHeading label="Residential History" />
          <p className="text-xs mb-3" style={{ color: "var(--color-text-muted)" }}>
            Previous addresses with dates, landlord contact, and reason for leaving — 2 to 5 years required.
          </p>
          <div
            className="rounded-lg border p-4 mb-3"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}
          >
            <div className="grid grid-cols-2 gap-3 mb-3">
              <Field label="Previous address" placeholder="456 Prior Ave, City, ST" required={false} />
              <Field label="Dates" placeholder="Jan 2022 – Present" required={false} />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <Field label="Landlord name" placeholder="John Doe" required={false} />
              <Field label="Landlord phone" placeholder="(303) 555-0199" required={false} type="tel" />
            </div>
            <Field label="Reason for leaving" placeholder="Relocating for work" required={false} />
          </div>
          <button className="text-sm font-medium" style={{ color: "var(--color-primary)" }}>+ Add another address</button>

          {/* Optional: Employment */}
          <SectionHeading label="Employment (optional)" />
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Field label="Employer" placeholder="Acme Corp" required={false} />
            <Field label="Job title" placeholder="Software Engineer" required={false} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tenure" placeholder="2 years" required={false} />
            <Field label="Supervisor phone" placeholder="(303) 555-0150" required={false} type="tel" />
          </div>

          <div className="mt-8 pt-6 border-t" style={{ borderColor: "var(--color-border)" }}>
            <BranchChooser
              label="Save & Continue →"
              className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
              style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
              happyPath={{ label: "Details saved — review fee terms", href: "/application-workflow/fee-terms" }}
              errorPaths={[
                { label: "Session timed out during form entry", href: "/application-workflow/details/session-timeout" },
              ]}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
