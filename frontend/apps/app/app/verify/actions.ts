"use server";

import crypto from "crypto";
import {
  CognitoIdentityProviderClient,
  ConfirmSignUpCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { redirect } from "next/navigation";

const cognitoClient = new CognitoIdentityProviderClient({
  region: process.env.COGNITO_REGION ?? "us-west-2",
});

function secretHash(username: string): string {
  return crypto
    .createHmac("sha256", process.env.COGNITO_CLIENT_SECRET!)
    .update(username + process.env.COGNITO_CLIENT_ID!)
    .digest("base64");
}

export type VerifyState = { error?: string } | undefined;

export async function verifyAction(
  _prev: VerifyState,
  formData: FormData,
): Promise<VerifyState> {
  const email = (formData.get("email") as string)?.trim();
  const code = (formData.get("code") as string)?.trim();

  if (!email || !code) {
    return { error: "Email and verification code are required." };
  }

  try {
    await cognitoClient.send(
      new ConfirmSignUpCommand({
        ClientId: process.env.COGNITO_CLIENT_ID!,
        SecretHash: secretHash(email),
        Username: email,
        ConfirmationCode: code,
      }),
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Verification failed.";
    return { error: msg };
  }

  redirect("/login");
}
