"use server";

import {
  CognitoIdentityProviderClient,
  ForgotPasswordCommand,
} from "@aws-sdk/client-cognito-identity-provider";

const cognitoClient = new CognitoIdentityProviderClient({
  region: process.env.COGNITO_REGION ?? "us-west-2",
});

// email is set on success so the client can navigate to /reset-password?email=...
export type ForgotPasswordState = { error?: string; email?: string } | undefined;

export async function forgotPasswordAction(
  _prev: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const email = (formData.get("email") as string)?.trim();

  if (!email) {
    return { error: "Email is required." };
  }

  try {
    await cognitoClient.send(
      new ForgotPasswordCommand({
        ClientId: process.env.COGNITO_CLIENT_ID!,
        Username: email,
      }),
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Request failed.";
    return { error: msg };
  }

  // Return email on success — client component navigates to /reset-password?email=...
  // browser-side to avoid the server-to-server ConnectTimeoutError.
  return { email };
}
