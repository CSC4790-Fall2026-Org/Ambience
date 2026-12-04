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

        // Postgres rejects a batch that contains the same row twice, so de-duplicate first
        const uniqueRows = Array.from(new Map(rows.map((r) => [r.track_id, r])).values());

        if (uniqueRows.length) {
          const { error } = await supabase
            .from("shared_plays")
            .upsert(uniqueRows, { onConflict: "user_id,track_id" });
          if (error) throw error;
        }

        // Publish playlists too. Only touched when the app sent a list, so a failed
    // playlist fetch on the phone never wipes what's already shared.
    if (Array.isArray(body.playlists)) {
      // A user's very first sync backdates their existing playlists so they
      // don't all show up as "just added". Only later ones count as new.
      const { count } = await supabase
        .from("shared_playlists")
        .select("playlist_id", { count: "exact", head: true })
        .eq("user_id", user.id);
      const firstSync = (count ?? 0) === 0;

      const plRowsRaw = body.playlists
        .slice(0, 30)
        .map((p: any, i: number) => {
          const url = str(p?.url, 300);
          const imageUrl = str(p?.imageUrl, 300);
          return {
            user_id: user.id,
            playlist_id: str(p?.id, 64),
            name: str(p?.name, 200),
            url: url.startsWith("https://open.spotify.com/") ? url : null,
            image_url: imageUrl.startsWith("https://") ? imageUrl : null,
            position: i,
            ...(firstSync ? { updated_at: "2000-01-01T00:00:00Z" } : {}),
          };
        })
        .filter((r: any) => /^[A-Za-z0-9]+$/.test(r.playlist_id) && r.name);

        const plRows = Array.from(new Map(plRowsRaw.map((r: any) => [r.playlist_id, r])).values()) as any[];
        
      if (plRows.length) {
        const { error } = await supabase
          .from("shared_playlists")
          .upsert(plRows, { onConflict: "user_id,playlist_id" });
        if (error) throw error;
      }

      // Remove playlists the user no longer has
      let del = supabase.from("shared_playlists").delete().eq("user_id", user.id);
      if (plRows.length) {
        del = del.not("playlist_id", "in", `(${plRows.map((r: any) => r.playlist_id).join(",")})`);
      }
      await del;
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