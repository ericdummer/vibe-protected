import Stepper from "../_components/Stepper";
import { BranchChooser } from "../_components/BranchChooser";

function ReviewSection({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="mb-5">
      <h2 className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "var(--color-text-muted)" }}>
        {title}
      </h2>
      <div className="rounded-lg border divide-y" style={{ borderColor: "var(--color-border)" }}>
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between px-4 py-3 text-sm"
            style={{ background: "var(--color-background)" }}
          >
            <span style={{ color: "var(--color-text-muted)" }}>{label}</span>
            <span className="font-medium text-right ml-4" style={{ color: "var(--color-text-base)" }}>{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReviewPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-xl mx-auto">
        <Stepper current={6} />

        <h1 className="text-xl font-bold mb-1" style={{ color: "var(--color-text-base)" }}>Review Your Application</h1>
        <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
          Please confirm everything looks correct before submitting.
        </p>

        <ReviewSection
          title="Listing"
          rows={[
            ["Address", "2847 Maple Ridge Dr, Unit 4B"],
            ["City / State", "Denver, CO 80203"],
            ["Monthly rent", "$2,400"],
            ["Move-in date", "Aug 1, 2026"],
            ["Referral source", "Zillow"],
          ]}
        />

        <ReviewSection
          title="Contact"
          rows={[
            ["Full name", "Jane Smith"],
            ["Phone", "(303) 555-0100"],
            ["Email", "jane@example.com"],
            ["Current address", "123 Current St, Denver, CO"],
          ]}
        />

        <ReviewSection
          title="Household"
          rows={[
            ["Occupants", "Jane Smith (lease signer)"],
            ["Pets", "None"],
          ]}
        />

        <ReviewSection
          title="Residential History"
          rows={[
            ["Previous address", "456 Prior Ave, Denver, CO"],
            ["Dates", "Jan 2022 – Jul 2026"],
            ["Landlord", "John Doe · (303) 555-0199"],
            ["Reason for leaving", "Relocating for work"],
          ]}
        />

        <ReviewSection
          title="Employment"
          rows={[
            ["Employer", "Acme Corp"],
            ["Job title", "Software Engineer"],
            ["Tenure", "2 years"],
          ]}
        />

        <ReviewSection
          title="Verification & Payment"
          rows={[
            ["Identity verification", "Completed via Plaid ✓"],
            ["Income verification", "Completed via Plaid ✓"],
            ["Application fee", "$50.00 paid ✓"],
          ]}
        />

        <div
          className="rounded-lg border p-4 mb-6 text-sm"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)", color: "var(--color-text-muted)" }}
        >
          By submitting, you certify that all information provided is accurate and complete to the best of your knowledge.
        </div>

        <BranchChooser
          label="Submit Application →"
          className="w-full flex items-center justify-center rounded-lg px-4 py-3 text-sm font-semibold"
          style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          happyPath={{ label: "Application submitted — view confirmation", href: "/application-workflow/confirmation" }}
          errorPaths={[
            { label: "Submission failed — network error", href: "/application-workflow/review/submit-failed" },
          ]}
        />
      </div>
    </main>
  );
}
