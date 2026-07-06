interface ComingSoonProps {
  title: string;
}

export default function ComingSoon({ title }: ComingSoonProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 py-6 text-center bg-[var(--color-background)]">
      <div className="flex h-16 w-16 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-surface)] border border-[var(--color-border)]">
        <svg
          className="h-8 w-8 text-[var(--color-text-muted)]"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 6v6l4 2M12 21a9 9 0 100-18 9 9 0 000 18z"
          />
        </svg>
      </div>
      <h1 className="text-lg font-semibold tracking-tight text-[var(--color-text-base)]">
        {title}
      </h1>
      <p className="text-sm text-[var(--color-text-muted)]">
        Coming soon — this section isn&apos;t ready yet.
      </p>
    </div>
  );
}
