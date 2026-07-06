"use server";

import {
  CognitoIdentityProviderClient,
  ConfirmForgotPasswordCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { redirect } from "next/navigation";

const cognitoClient = new CognitoIdentityProviderClient({
  region: process.env.COGNITO_REGION ?? "us-west-2",
});

export type ResetPasswordState = { error?: string } | undefined;

export async function resetPasswordAction(
  _prev: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const email = (formData.get("email") as string)?.trim();
  const code = (formData.get("code") as string)?.trim();
  const password = formData.get("password") as string;

  if (!email || !code || !password) {
    return { error: "All fields are required." };
  }

  try {
    await cognitoClient.send(
      new ConfirmForgotPasswordCommand({
        ClientId: process.env.COGNITO_CLIENT_ID!,
        Username: email,
        ConfirmationCode: code,
        Password: password,
      }),
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Password reset failed.";
    return { error: msg };
  }

  redirect("/login");
}
