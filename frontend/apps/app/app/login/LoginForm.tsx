"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { signIn, getSession } from "next-auth/react";
import { Button, Input, Label } from "@frontend/ui";
import { useTheme } from "../../themes/ThemeContext";
import { PERSONA_HOME } from "@/constants/personas";

export default function LoginForm({ urlError }: { urlError?: string }) {
  const router = useRouter();
  const { theme } = useTheme();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(
    urlError === "CredentialsSignin" ? "No account found for that email." : null
  );
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }

    setIsPending(true);
    try {
      const result = await signIn("local-dev", { email, redirect: false });
      if (!result?.error) {
        const session = await getSession();
        const persona = session?.user?.persona;
        const dest = (persona && PERSONA_HOME[persona]) ?? "/items";
        if (!persona || !PERSONA_HOME[persona]) {
          console.error("local-dev login: unrecognized or missing persona", persona, "— redirecting to /items");
        }
        router.push(dest);
      } else {
        console.error("local-dev signIn failed", result.error);
        setError("No account found for that email.");
      }
    } catch (err) {
      console.error("local-dev signIn failed", err);
      setError("No account found for that email.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-background)] px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Image
              src={theme.logoUrl}
              alt={theme.companyName}
              width={40}
              height={40}
              className="object-contain"
            />
            <span className="text-lg font-semibold text-[var(--color-text-base)]">
              {theme.companyName}
            </span>
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text-base)]">
              Sign in
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-[var(--color-danger)]">
              {error}
            </p>
          )}

          <Button type="submit" pending={isPending} pendingText="Signing in…">
            Sign in
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--color-text-muted)]">
          <Link
            href="/login-cognito"
            className="font-medium text-[var(--color-primary)] hover:underline"
          >
            View production login flow
          </Link>
        </p>
      </div>
    </div>
  );
}
