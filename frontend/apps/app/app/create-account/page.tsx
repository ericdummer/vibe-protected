"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button, Input, Label } from "@frontend/ui";
import { useTheme } from "../../themes/ThemeContext";
import { createAccountAction } from "./actions";

export default function CreateAccountPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const [state, action, pending] = useActionState(createAccountAction, undefined);

  useEffect(() => {
    if (state?.email) {
      router.push(`/verify?email=${encodeURIComponent(state.email)}`);
    }
  }, [state?.email, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-background)] px-4 py-8">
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
              Create your account
            </h1>
            <p className="text-sm text-[var(--color-text-muted)]">
              Set up your workspace.
            </p>
          </div>
        </div>

        <form action={action} className="space-y-4">
          <div className="flex gap-3">
            <div className="flex-1 space-y-1">
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                name="firstName"
                type="text"
                autoComplete="given-name"
                required
              />
            </div>
            <div className="flex-1 space-y-1">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                name="lastName"
                type="text"
                autoComplete="family-name"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@company.com"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              placeholder="••••••••"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="companyName">Company name</Label>
            <Input
              id="companyName"
              name="companyName"
              type="text"
              autoComplete="organization"
              required
              placeholder="Acme Corp"
            />
          </div>

          {state?.error && (
            <p className="text-sm text-[var(--color-danger)]">{state.error}</p>
          )}

          <Button type="submit" pending={pending} pendingText="Creating account…">
            Create account
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--color-text-muted)]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--color-primary)] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
