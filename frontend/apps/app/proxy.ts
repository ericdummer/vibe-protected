import crypto from "crypto";
import { auth } from "@/auth";
import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { encode } from "next-auth/jwt";
import { NextResponse } from "next/server";
import { PERSONA_HOME } from "@/constants/personas";

const cognitoClient = new CognitoIdentityProviderClient({
  region: process.env.COGNITO_REGION ?? "us-west-2",
});

function cognitoSecretHash(username: string): string {
  const clientId = process.env.COGNITO_CLIENT_ID!;
  const clientSecret = process.env.COGNITO_CLIENT_SECRET!;
  return crypto
    .createHmac("sha256", clientSecret)
    .update(username + clientId)
    .digest("base64");
}

const REFRESH_THRESHOLD_SECONDS = 5 * 60;

const PUBLIC_PATHS = new Set([
  "/login",
  "/login-cognito",
  "/create-account",
  "/verify",
  "/forgot-password",
  "/reset-password",
]);


function isAuthApiPath(pathname: string): boolean {
  if (pathname.startsWith("/api/auth/")) return true;
  // E2E test-signin endpoint — only active when NEXTAUTH_TEST_BYPASS=true
  if (pathname === "/api/e2e/test-signin") return true;
  return false;
}

export default auth(async function proxy(req) {
  const pathname = req.nextUrl.pathname;

  // ALB health check — bypass all auth logic unconditionally
  if (pathname === "/api/health") {
    return NextResponse.next();
  }

  // NextAuth's own API routes must always pass through untouched. Redirecting
  // them (e.g. /api/auth/session for a logged-in user) breaks client-side
  // session fetches like getSession()/useSession(), which then silently see
  // no persona.
  if (isAuthApiPath(pathname)) {
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.has(pathname)) {
    // Redirect authenticated users away from public auth pages
    if (req.auth?.user?.persona) {
      const home = PERSONA_HOME[req.auth.user.persona];
      if (home) {
        return NextResponse.redirect(new URL(home, req.url));
      }
    }
    return NextResponse.next();
  }

  // No session → redirect to login
  if (!req.auth) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (req.auth.local_dev === true) {
    return NextResponse.next();
  }

  const token = req.auth as typeof req.auth & {
    accessToken?: string;
    refreshToken?: string;
    tokenIssuedAt?: number;
    expiresIn?: number;
  };

  const issuedAt = token.tokenIssuedAt ?? 0;
  const expiresIn = token.expiresIn ?? 3600;
  const nowSeconds = Math.floor(Date.now() / 1000);
  const remainingSeconds = expiresIn - (nowSeconds - issuedAt);

  if (remainingSeconds < REFRESH_THRESHOLD_SECONDS && token.refreshToken) {
    try {
      const resp = await cognitoClient.send(
        new InitiateAuthCommand({
          AuthFlow: "REFRESH_TOKEN_AUTH",
          ClientId: process.env.COGNITO_CLIENT_ID!,
          AuthParameters: {
            REFRESH_TOKEN: token.refreshToken,
            SECRET_HASH: cognitoSecretHash(req.auth?.user?.email ?? ""),
          },
        }),
      );

      const result = resp.AuthenticationResult;
      if (result?.AccessToken) {
        const newTokenIssuedAt = Math.floor(Date.now() / 1000);
        const newExpiresIn = result.ExpiresIn ?? 3600;

        const updatedJwt = await encode({
          token: {
            ...token,
            accessToken: result.AccessToken,
            tokenIssuedAt: newTokenIssuedAt,
            expiresIn: newExpiresIn,
          },
          secret: process.env.AUTH_SECRET!,
          salt: "authjs.session-token",
        });

        const response = NextResponse.next();
        const isSecure = req.url.startsWith("https://");
        response.cookies.set("authjs.session-token", updatedJwt, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          secure: isSecure,
          maxAge: newExpiresIn,
        });
        return response;
      }
    } catch (err) {
      console.error("Cognito token refresh failed:", err);
      const response = NextResponse.redirect(new URL("/login", req.url));
      response.cookies.delete("authjs.session-token");
      return response;
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
