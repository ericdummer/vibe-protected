import Link from "next/link";
import Stepper from "../_components/Stepper";

export default function ConfirmationPage() {
  return (
    <main className="min-h-screen py-10 px-4" style={{ background: "var(--color-background)" }}>
      <div className="max-w-lg mx-auto">
        <Stepper current={7} />

        <div
          className="rounded-xl border p-8 text-center"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <div
            className="mx-auto mb-5 h-16 w-16 rounded-full flex items-center justify-center text-3xl"
            style={{ background: "var(--color-success)", color: "white" }}
          >
            ✓
          </div>

          <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--color-text-base)" }}>
            Application Submitted
          </h1>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
            2847 Maple Ridge Dr, Unit 4B · Denver, CO 80203
          </p>

          <div
            className="rounded-lg border px-5 py-4 mb-6 inline-block text-left w-full"
            style={{ borderColor: "var(--color-border)", background: "var(--color-background)" }}
          >
            <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "var(--color-text-muted)" }}>
              Application Reference
            </p>
            <p className="font-mono text-lg font-bold" style={{ color: "var(--color-primary)" }}>
              APP-2026-00847
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
              Submitted Jun 17, 2026 at 4:32 PM
            </p>
          </div>

          {/* Next steps */}
          <div className="text-left mb-6">
            <p className="text-sm font-medium mb-3" style={{ color: "var(--color-text-base)" }}>What happens next</p>
            <ol className="space-y-3">
              {[
                { step: "1", text: "The property manager receives your complete application immediately." },
                { step: "2", text: "You'll hear back within 3–5 business days." },
                { step: "3", text: "If approved, you'll receive a lease offer by email." },
              ].map((item) => (
                <li key={item.step} className="flex items-start gap-3 text-sm" style={{ color: "var(--color-text-muted)" }}>
                  <span
                    className="h-5 w-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
                    style={{ background: "var(--color-border)", color: "var(--color-text-muted)" }}
                  >
                    {item.step}
                  </span>
                  {item.text}
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-2">
            <Link
              href="/application-workflow"
              className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium border"
              style={{ borderColor: "var(--color-border)", color: "var(--color-text-base)", background: "var(--color-background)" }}
            >
              ← Back to wireframes index
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
