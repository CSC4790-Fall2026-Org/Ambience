import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireUser } from "@/lib/social-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: links, error: lErr } = await supabase
      .from("friendships")
      .select("friend_id")
      .eq("user_id", user.id);
    if (lErr) throw lErr;

    const ids = (links ?? []).map((l) => l.friend_id);
    if (!ids.length) return NextResponse.json({ friends: [], items: [], playlists: [] });

    const { data: profiles, error: pErr } = await supabase
      .from("profiles")
      .select("spotify_id, display_name, avatar_url, share_activity")
      .in("spotify_id", ids);
    if (pErr) throw pErr;

    const byId = new Map((profiles ?? []).map((p) => [p.spotify_id, p]));
    const sharingIds = (profiles ?? []).filter((p) => p.share_activity).map((p) => p.spotify_id);

    const items: any[] = [];
    const playlists: any[] = [];

    if (sharingIds.length) {
      const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();

      const [playsRes, listsRes] = await Promise.all([
        supabase
          .from("shared_plays")
          .select("*")
          .in("user_id", sharingIds)
          .order("played_at", { ascending: false })
          .limit(100),
        supabase
          .from("shared_playlists")
          .select("*")
          .in("user_id", sharingIds)
          .gt("updated_at", cutoff)
          .order("updated_at", { ascending: false })
          .limit(50),
      ]);
      if (playsRes.error) throw playsRes.error;
      if (listsRes.error) throw listsRes.error;

      // At most 3 recent songs per friend so one person can't fill the feed
      const playCount = new Map<string, number>();
      for (const p of playsRes.data ?? []) {
        const n = playCount.get(p.user_id) ?? 0;
        if (n >= 3) continue;
        playCount.set(p.user_id, n + 1);
        const prof = byId.get(p.user_id);
        items.push({
          userId: p.user_id,
          displayName: prof?.display_name ?? "Friend",
          avatarUrl: prof?.avatar_url ?? null,
          trackId: p.track_id,
          title: p.title,
          artist: p.artist,
          imageUrl: p.image_url,
          url: p.url,
          playedAt: p.played_at,
        });
      }

      // At most 2 recently added playlists per friend
      const listCount = new Map<string, number>();
      for (const p of listsRes.data ?? []) {
        const n = listCount.get(p.user_id) ?? 0;
        if (n >= 2) continue;
        listCount.set(p.user_id, n + 1);
        const prof = byId.get(p.user_id);
        playlists.push({
          userId: p.user_id,
          displayName: prof?.display_name ?? "Friend",
          avatarUrl: prof?.avatar_url ?? null,
          playlistId: p.playlist_id,
          name: p.name,
          url: p.url,
          imageUrl: p.image_url,
          addedAt: p.updated_at,
        });
      }
    }

    return NextResponse.json({
      friends: (profiles ?? []).map((p) => ({
        id: p.spotify_id,
        displayName: p.display_name,
        avatarUrl: p.avatar_url,
      })),
      items: items.slice(0, 30),
      playlists: playlists.slice(0, 20),
    });
  } catch (e: any) {
    console.error("social/feed:", e);
    return NextResponse.json({ error: e?.message ?? "Server error" }, { status: 500 });
  }
}