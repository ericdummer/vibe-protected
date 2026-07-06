export const dynamic = "force-dynamic";

export default function Home() {
  const appUrl = process.env.APP_URL ?? "http://localhost:3001";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Welcome to Vibe App</h1>
      <p className="text-sm text-gray-500 max-w-sm text-center">
        A full-stack starter built on FastAPI, Next.js, Cognito, and Pulumi.
      </p>
      <a
        href={`${appUrl}/login`}
        className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition-colors hover:opacity-80"
      >
        Get started
      </a>
    </main>
  );
}
