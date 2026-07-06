import Stepper from "../_components/Stepper";
import { BranchChooser } from "../_components/BranchChooser";

export default function VerifyPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-lg mx-auto">
        <Stepper current={1} />

        <div
          className="rounded-xl border p-8 text-center"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <div
            className="mx-auto mb-5 h-16 w-16 rounded-full flex items-center justify-center text-3xl"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            ✉
          </div>

          <h1 className="text-xl font-bold mb-2" style={{ color: "var(--color-text-base)" }}>
            Check your email
          </h1>
          <p className="text-sm mb-1" style={{ color: "var(--color-text-muted)" }}>
            We sent a verification link to
          </p>
          <p className="font-medium text-sm mb-6" style={{ color: "var(--color-text-base)" }}>
            applicant@example.com
          </p>

          <div
            className="rounded-lg border p-4 text-sm mb-6 text-left"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)", color: "var(--color-text-muted)" }}
          >
            <p className="font-medium mb-1" style={{ color: "var(--color-text-base)" }}>What to do next</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Open the email from Best Renter</li>
              <li>Click the verification link</li>
              <li>Return here to continue your application</li>
            </ol>
          </div>

          <BranchChooser
            label="I've verified my email →"
            className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold mb-3"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
            happyPath={{ label: "Email verified — fill in application details", href: "/application-workflow/details" }}
            errorPaths={[
              { label: "Verification link expired", href: "/application-workflow/verify/email-expired" },
            ]}
          />

          <button
            className="w-full text-sm py-2"
            style={{ color: "var(--color-primary)" }}
          >
            Resend verification email
          </button>
        </div>

        <p className="text-xs text-center mt-4" style={{ color: "var(--color-text-muted)" }}>
          Didn&apos;t receive it? Check your spam folder or try a different email address.
        </p>
      </div>
    </main>
  );
}
