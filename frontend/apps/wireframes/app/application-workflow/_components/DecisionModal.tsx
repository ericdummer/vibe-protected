import Link from "next/link"

type DecisionAction = {
  label: string
  href: string
  variant: "primary" | "secondary" | "danger"
}

type DecisionModalProps = {
  title: string
  description: string
  actions: DecisionAction[]
}

export function DecisionModal({ title, description, actions }: DecisionModalProps) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.5)" }}
    >
      <div
        className="w-full max-w-sm rounded-xl shadow-2xl"
        style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
      >
        <div className="p-6">
          <div className="flex items-start gap-3 mb-5">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
              <div
                className="absolute inset-0 rounded-full"
                style={{ background: "var(--color-danger, #dc2626)", opacity: 0.15 }}
              />
              <span className="relative text-lg" style={{ color: "var(--color-danger, #dc2626)" }}>
                ⚠
              </span>
            </div>
            <div>
              <h2 className="font-semibold text-base" style={{ color: "var(--color-text-base)" }}>
                {title}
              </h2>
              <p className="text-sm mt-1" style={{ color: "var(--color-text-muted)" }}>
                {description}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {actions.map((action, i) => {
              const style =
                action.variant === "primary"
                  ? { background: "var(--color-primary)", color: "var(--color-primary-fg)" }
                  : action.variant === "danger"
                    ? { background: "var(--color-danger, #dc2626)", color: "#ffffff" }
                    : {
                        background: "var(--color-background)",
                        color: "var(--color-text-base)",
                        border: "1px solid var(--color-border)",
                      }
              return (
                <Link
                  key={i}
                  href={action.href}
                  className="w-full flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium"
                  style={style}
                >
                  {action.label}
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
