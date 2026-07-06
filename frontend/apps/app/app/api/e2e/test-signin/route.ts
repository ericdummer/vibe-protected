import { NextRequest, NextResponse } from "next/server";
import { encode } from "@auth/core/jwt";
import { signTestToken } from "@/auth";

export async function POST(req: NextRequest) {
  if (process.env.NEXTAUTH_TEST_BYPASS !== "true") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const { email, sub, persona } = (await req.json()) as {
      email: string;
      sub: string;
      persona?: string;
    };

    if (!email || !sub) {
      return NextResponse.json(
        { error: "email and sub are required" },
        { status: 400 },
      );
    }

    const issuedAt = Math.floor(Date.now() / 1000);
    const accessToken = await signTestToken(email, sub);

    // Best-effort probe: verify the sub exists in the DB. Non-fatal on network
    // errors so a momentary API blip doesn't kill the entire E2E setup.
    const apiUrl = process.env.INTERNAL_API_URL ?? "http://localhost:8000";
    try {
      const probe = await fetch(`${apiUrl}/api/v1/properties`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (probe.status === 401) {
        const body = await probe.json().catch(() => ({}));
        return NextResponse.json(
          {
            error:
              `Backend rejected bypass token: ${JSON.stringify(body)} — ` +
              "did you run seed_e2e_users.py?",
          },
          { status: 400 },
        );
      }
    } catch (probeErr) {
      console.error("[test-signin] backend probe failed (non-fatal):", probeErr);
    }

    const sessionToken = await encode({
      token: {
        sub,
        email,
        persona: persona ?? undefined,
        accessToken,
        tokenIssuedAt: issuedAt,
        expiresIn: 3600,
      },
      secret: process.env.AUTH_SECRET!,
      salt: "authjs.session-token",
      maxAge: 3600,
    });

    // Return sessionToken in body so global-setup can inject it via
    // context.addCookies() without needing a page navigation.
    const res = NextResponse.json({ ok: true, sessionToken });
    res.cookies.set("authjs.session-token", sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    return res;
  } catch (err) {
    console.error("[test-signin] unexpected error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
