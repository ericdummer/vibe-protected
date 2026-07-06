import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center" style={{ background: "var(--color-background)" }}>
      <Image
        src="/404-dino.png"
        alt="A dinosaur looking lost"
        width={240}
        height={240}
        priority
        className="mb-8"
        style={{ height: "auto" }}
      />

      <p className="text-sm font-semibold uppercase tracking-widest mb-2" style={{ color: "var(--color-text-muted)" }}>
        404 Page Not Found
      </p>

      <h1 className="text-4xl font-bold mb-3" style={{ color: "var(--color-text-base)" }}>
        Oops, no one is home.
      </h1>

      <p className="text-base mb-8 max-w-sm" style={{ color: "var(--color-text-muted)" }}>
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>

      <Link
        href="/"
        className="inline-flex items-center rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"
        style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
      >
        Back to home
      </Link>
    </div>
  );
}
