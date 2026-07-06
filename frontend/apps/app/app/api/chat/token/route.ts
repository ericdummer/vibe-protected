import { auth } from "@/auth";
import { NextResponse } from "next/server";

export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const apiUrl =
      process.env.INTERNAL_API_URL ?? "http://api:8000";
    const res = await fetch(`${apiUrl}/api/v1/chat/session`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      console.error("Chat token service returned non-OK status:", res.status);
      return NextResponse.json(
        { error: "Token service unavailable" },
        { status: 503 }
      );
    }
    const data = await res.json();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    console.error("Failed to fetch chat token:", e);
    return NextResponse.json(
      { error: "Token service unavailable" },
      { status: 503 }
    );
  }
}
