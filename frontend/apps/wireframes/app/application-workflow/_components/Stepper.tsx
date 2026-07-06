const DEFAULT_STEPS = [
  { label: "Email" },
  { label: "Verify" },
  { label: "Details" },
  { label: "Fee Terms" },
  { label: "Payment" },
  { label: "Verification" },
  { label: "Review" },
  { label: "Done" },
];

export default function Stepper({
  current,
  steps = DEFAULT_STEPS,
}: {
  current: number
  steps?: { label: string }[]
}) {
  return (
    <div className="w-full flex items-center gap-0 mb-8">
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={step.label} className="flex items-center flex-1 min-w-0">
            <div className="flex flex-col items-center shrink-0">
              <div
                className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold"
                style={{
                  background: done
                    ? "var(--color-success)"
                    : active
                    ? "var(--color-primary)"
                    : "var(--color-border)",
                  color: done || active ? "white" : "var(--color-text-muted)",
                }}
              >
                {done ? "✓" : i + 1}
              </div>
              <span
                className="text-[10px] mt-1 text-center leading-tight"
                style={{ color: active ? "var(--color-primary)" : "var(--color-text-muted)" }}
              >
                {step.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className="h-px flex-1 mx-1 mb-4"
                style={{ background: done ? "var(--color-success)" : "var(--color-border)" }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
