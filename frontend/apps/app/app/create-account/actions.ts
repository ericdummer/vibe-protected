"use server";

import crypto from "crypto";
import {
  CognitoIdentityProviderClient,
  SignUpCommand,
} from "@aws-sdk/client-cognito-identity-provider";

const cognitoClient = new CognitoIdentityProviderClient({
  region: process.env.COGNITO_REGION ?? "us-west-2",
});

function secretHash(username: string): string {
  return crypto
    .createHmac("sha256", process.env.COGNITO_CLIENT_SECRET!)
    .update(username + process.env.COGNITO_CLIENT_ID!)
    .digest("base64");
}

function friendlySignUpError(err: unknown): string {
  // AWS SDK v3 service errors set `__type` to the exception name. Using `instanceof`
  // or `err.name` can silently fail after Next.js server-action bundling; `__type` is
  // a plain enumerable property that always survives serialisation.
  const code =
    typeof err === "object" && err !== null
      ? String((err as Record<string, unknown>).__type ?? "")
      : "";
  switch (code) {
    case "UsernameExistsException":
      return "An account with this email already exists.";
    case "InvalidPasswordException":
      return "Password must be at least 8 characters and include uppercase, lowercase, and a number.";
    case "InvalidParameterException":
      return "Please check your details and try again.";
    default:
      return "Sign-up failed. Please try again.";
  }
}

// email is set on success so the client can navigate to /verify?email=...
export type CreateAccountState = { error?: string; email?: string } | undefined;

export async function createAccountAction(
  _prev: CreateAccountState,
  formData: FormData,
): Promise<CreateAccountState> {
  const firstName = (formData.get("firstName") as string)?.trim();
  const lastName = (formData.get("lastName") as string)?.trim();
  const email = (formData.get("email") as string)?.trim();
  const password = formData.get("password") as string;
  const companyName = (formData.get("companyName") as string)?.trim();

  if (!firstName || !lastName || !email || !password || !companyName) {
    return { error: "All fields are required." };
  }

  let cognitoSub: string;

  try {
    const resp = await cognitoClient.send(
      new SignUpCommand({
        ClientId: process.env.COGNITO_CLIENT_ID!,
        SecretHash: secretHash(email),
        Username: email,
        Password: password,
        UserAttributes: [
          { Name: "email", Value: email },
          { Name: "custom:persona", Value: "pm" },
          { Name: "custom:first_name", Value: firstName },
          { Name: "custom:last_name", Value: lastName },
        ],
      }),
    );
    cognitoSub = resp.UserSub!;
  } catch (err: unknown) {
    console.error("[createAccountAction] Cognito SignUp failed", err);
    return { error: friendlySignUpError(err) };
  }

  // Create tenant + user in the backend DB
  try {
    const apiUrl = process.env.API_URL ?? "http://localhost:8000";
    const res = await fetch(`${apiUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cognito_sub: cognitoSub,
        email,
        first_name: firstName,
        last_name: lastName,
        company_name: companyName,
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { error: body?.detail ?? "Failed to create account. Please try again." };
    }
  } catch (err) {
    console.error("[createAccountAction] backend register fetch failed", {
      apiUrl: process.env.API_URL,
      error: err instanceof Error ? err.message : String(err),
    });
    return { error: "Could not reach the server. Please try again." };
  }

  // Return email on success — client component navigates to /verify?email=...
  // browser-side, avoiding the server-to-server ConnectTimeoutError that
  // redirect() triggers in a Server Action behind a load balancer.
  return { email };
}
