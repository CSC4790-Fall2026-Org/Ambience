import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireUser } from "@/lib/social-auth";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const friendId = decodeURIComponent(id);

    // Only friends can view a profile
    const { data: link } = await supabase
      .from("friendships")
      .select("user_id")
      .eq("user_id", user.id)
      .eq("friend_id", friendId)
      .maybeSingle();
    if (!link) {
      return NextResponse.json({ error: "You're not friends with this person." }, { status: 403 });
    }

    const { data: profile, error: pErr } = await supabase
      .from("profiles")
      .select("spotify_id, display_name, avatar_url, share_activity")
      .eq("spotify_id", friendId)
      .single();
    if (pErr) throw pErr;

    let plays: any[] = [];
    let playlists: any[] = [];

    if (profile.share_activity) {
      const [playsRes, listsRes] = await Promise.all([
        supabase
          .from("shared_plays")
          .select("*")
          .eq("user_id", friendId)
          .order("played_at", { ascending: false })
          .limit(20),
        supabase
          .from("shared_playlists")
          .select("*")
          .eq("user_id", friendId)
          .order("position", { ascending: true })
          .limit(30),
      ]);
      if (playsRes.error) throw playsRes.error;
      if (listsRes.error) throw listsRes.error;

      plays = (playsRes.data ?? []).map((p) => ({
        trackId: p.track_id,
        title: p.title,
        artist: p.artist,
        imageUrl: p.image_url,
        url: p.url,
        playedAt: p.played_at,
      }));
      playlists = (listsRes.data ?? []).map((p) => ({
        id: p.playlist_id,
        name: p.name,
        url: p.url,
        imageUrl: p.image_url,
      }));
    }

    return NextResponse.json({
      profile: {
        id: profile.spotify_id,
        displayName: profile.display_name,
        avatarUrl: profile.avatar_url,
        sharing: profile.share_activity,
      },
      plays,
      playlists,
    });
  } catch (e: any) {
    console.error("social/friend:", e);
    return NextResponse.json({ error: e?.message ?? "Server error" }, { status: 500 });
  }
}