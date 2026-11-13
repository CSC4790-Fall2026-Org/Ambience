import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireUser } from "@/lib/social-auth";

export const dynamic = "force-dynamic";

//add a friend by invite code
export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const code = String(body.code ?? "").trim().toUpperCase().slice(0, 16);
    if (!/^[A-Z0-9]{4,16}$/.test(code)) {
      return NextResponse.json({ error: "That doesn't look like an invite code." }, { status: 400 });
    }

    const { data: friend } = await supabase
      .from("profiles")
      .select("spotify_id, display_name, avatar_url")
      .eq("invite_code", code)
      .maybeSingle();

    if (!friend) return NextResponse.json({ error: "No one has that code." }, { status: 404 });
    if (friend.spotify_id === user.id) {
      return NextResponse.json({ error: "That's your own code." }, { status: 400 });
    }

    // Two rows so each person can look up their friends with one simple query
    const { error } = await supabase.from("friendships").upsert(
      [
        { user_id: user.id, friend_id: friend.spotify_id },
        { user_id: friend.spotify_id, friend_id: user.id },
      ],
      { onConflict: "user_id,friend_id", ignoreDuplicates: true }
    );
    if (error) throw error;

    return NextResponse.json({
      friend: {
        id: friend.spotify_id,
        displayName: friend.display_name,
        avatarUrl: friend.avatar_url,
      },
    });
  } catch (e: any) {
    console.error("social/friends:", e);
    return NextResponse.json({ error: e?.message ?? "Server error" }, { status: 500 });
  }
}