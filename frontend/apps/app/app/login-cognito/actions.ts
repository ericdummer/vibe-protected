"use server";

import { signIn } from "@/auth";
import { AuthError } from "next-auth";

export type LoginState = { error?: string; success?: true } | undefined;

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    throw err;
  }

  // Return success — the client component calls router.push("/login-cognito") so the
  // browser navigates to /login-cognito, proxy.ts sees the authenticated session, and
  // does a client-side redirect to the persona home. Keeping this browser-side
  // avoids the server-to-server fetch that Next.js does when redirect() is
  // called inside a Server Action (which times out in ECS behind Cloudflare).
  return { success: true };
}
