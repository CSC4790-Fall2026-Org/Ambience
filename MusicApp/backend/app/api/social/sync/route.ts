import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireUser } from "@/lib/social-auth";

export const dynamic = "force-dynamic";

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

//publish recent plays
export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile, error: pErr } = await supabase
      .from("profiles")
      .select("share_activity")
      .eq("spotify_id", user.id)
      .single();
    if (pErr) throw pErr;
    if (!profile.share_activity) return NextResponse.json({ synced: 0, sharing: false });

    const body = await request.json();
    const tracks: any[] = Array.isArray(body.tracks) ? body.tracks.slice(0, 20) : [];

    const rows = tracks
      .map((t) => {
        const playedAt = new Date(t?.playedAt);
        const url = str(t?.url, 300);
        const imageUrl = str(t?.imageUrl, 300);
        return {
          user_id: user.id,
          track_id: str(t?.id, 64),
          title: str(t?.title, 200),
          artist: str(t?.artist, 200),
          // Only accept real Spotify links and https images
          url: url.startsWith("https://open.spotify.com/") ? url : null,
          image_url: imageUrl.startsWith("https://") ? imageUrl : null,
          played_at: isNaN(playedAt.getTime()) ? null : playedAt.toISOString(),
        };
      })
      .filter((r) => r.track_id && r.title && r.artist && r.played_at);

    if (rows.length) {
      const { error } = await supabase
        .from("shared_plays")
        .upsert(rows, { onConflict: "user_id,track_id" });
      if (error) throw error;
    }

    // Keep the table small: drop plays older than 30 days
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    await supabase.from("shared_plays").delete().eq("user_id", user.id).lt("played_at", cutoff);

    return NextResponse.json({ synced: rows.length, sharing: true });
  } catch (e: any) {
    console.error("social/sync:", e);
    return NextResponse.json({ error: e?.message ?? "Server error" }, { status: 500 });
  }
}