import crypto from "crypto";
import { SignJWT } from "jose";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
} from "@aws-sdk/client-cognito-identity-provider";

const cognitoClient = new CognitoIdentityProviderClient({
  region: process.env.COGNITO_REGION ?? "us-west-2",
});

function decodeJwtPayload(token: string): Record<string, unknown> {
  const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const json = Buffer.from(base64, "base64").toString("utf-8");
  return JSON.parse(json);
}

function cognitoSecretHash(username: string): string {
  const clientId = process.env.COGNITO_CLIENT_ID!;
  const clientSecret = process.env.COGNITO_CLIENT_SECRET!;
  return crypto
    .createHmac("sha256", clientSecret)
    .update(username + clientId)
    .digest("base64");
}

export async function signTestToken(
  email: string,
  sub: string,
): Promise<string> {
  const bypassSecret = process.env.NEXTAUTH_BYPASS_SECRET;
  if (!bypassSecret) {
    throw new Error("NEXTAUTH_BYPASS_SECRET must be set when NEXTAUTH_TEST_BYPASS=true");
  }
  const secret = new TextEncoder().encode(bypassSecret);
  return new SignJWT({ sub, email, token_type: "bypass" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        try {
          const resp = await cognitoClient.send(
            new InitiateAuthCommand({
              AuthFlow: "USER_PASSWORD_AUTH",
              ClientId: process.env.COGNITO_CLIENT_ID!,
              AuthParameters: {
                USERNAME: email,
                PASSWORD: password,
                SECRET_HASH: cognitoSecretHash(email),
              },
            }),
          );

          const result = resp.AuthenticationResult;
          if (!result?.AccessToken || !result?.IdToken) return null;

          // custom:persona lives in the ID token, not the Access token
          const idPayload = decodeJwtPayload(result.IdToken);
          const accessPayload = decodeJwtPayload(result.AccessToken);
          const sub = accessPayload["sub"] as string;
          const persona = idPayload["custom:persona"] as string | undefined;

          return {
            id: sub,
            email,
            persona: persona ?? null,
            accessToken: result.AccessToken,
            refreshToken: result.RefreshToken,
            expiresIn: result.ExpiresIn ?? 3600,
            tokenIssuedAt: Math.floor(Date.now() / 1000),
          };
        } catch (err) {
          console.error("[auth] Cognito authorize failed:", err);
          return null;
        }
      },
    }),
    ...(process.env.LOCAL_DEV_AUTH === "true"
      ? [
          Credentials({
            id: "local-dev",
            name: "Local Dev",
            credentials: {
              email: { label: "Email", type: "email" },
            },
            async authorize(credentials) {
              const email = credentials?.email as string | undefined;
              if (!email) return null;
              const baseUrl =
                process.env.INTERNAL_API_URL ?? "http://localhost:8000";
              const url = `${baseUrl}/api/v1/internal/local-dev/user?email=${encodeURIComponent(email)}`;
              try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 5000);
                let res: Response;
                try {
                  res = await fetch(url, { signal: controller.signal });
                } finally {
                  clearTimeout(timeoutId);
                }
                if (!res.ok) {
                  console.error(
                    "local-dev user lookup failed",
                    res.status,
                    await res.text(),
                  );
                  return null;
                }
                const data = await res.json();
                const issuedAt = Math.floor(Date.now() / 1000);
                const sub = `local_dev_${data.email}`;
                const secret = new TextEncoder().encode(
                  process.env.AUTH_SECRET,
                );
                const accessToken = await new SignJWT({
                  sub,
                  email: data.email,
                  local_dev: true,
                })
                  .setProtectedHeader({ alg: "HS256" })
                  .setIssuedAt(issuedAt)
                  .setExpirationTime("30d")
                  .sign(secret);
                return {
                  id: sub,
                  email: data.email,
                  persona: data.persona,
                  local_dev: true,
                  accessToken,
                  tokenIssuedAt: issuedAt,
                  expiresIn: 2592000,
                };
              } catch (err) {
                console.error("local-dev user lookup threw", err);
                return null;
              }
            },
          }),
        ]
      : []),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        if (user.local_dev) {
          token.local_dev = true;
          // refreshToken intentionally omitted for local-dev sessions
        } else {
          token.refreshToken = user.refreshToken;
        }
        token.persona = user.persona ?? undefined;
        token.accessToken = user.accessToken;
        token.tokenIssuedAt = user.tokenIssuedAt;
        token.expiresIn = user.expiresIn;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.persona = token.persona;
      session.accessToken = token.accessToken;
      if (token.local_dev) {
        session.local_dev = true;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt", maxAge: 2592000 },
});
