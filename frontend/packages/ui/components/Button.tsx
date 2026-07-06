interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  pending?: boolean
  pendingText?: string
  variant?: "primary" | "ghost"
}

export function Button({
  pending,
  pendingText,
  variant = "primary",
  disabled,
  children,
  className = "",
  ...props
}: ButtonProps) {
  const base =
    "w-full rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
  const variants = {
    primary:
      "bg-[var(--color-primary)] text-[var(--color-primary-fg)] hover:opacity-90",
    ghost:
      "border border-[var(--color-border)] text-[var(--color-text-base)] hover:bg-[var(--color-surface)]",
  }
  return (
    <button
      disabled={pending || disabled}
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    >
      {pending && pendingText ? pendingText : children}
    </button>
  )
}
