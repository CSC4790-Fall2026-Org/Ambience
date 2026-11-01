// app/api/spotify/me/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Missing token" }, { status: 401 });
  }

  const res = await fetch("https://api.spotify.com/v1/me", {
    headers: { Authorization: authHeader },
    cache: "no-store",
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Spotify rejected the token" }, { status: res.status });
  }

  const p = await res.json();
  return NextResponse.json({
    id: p.id,
    displayName: p.display_name,
    email: p.email,
    product: p.product,
    avatarUrl: p.images?.[0]?.url ?? null,
  });
}