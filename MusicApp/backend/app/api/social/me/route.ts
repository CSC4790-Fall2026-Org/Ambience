import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireUser } from "@/lib/social-auth";

export const dynamic = "force-dynamic";

//invite code and sharing toggle
export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data, error } = await supabase
      .from("profiles")
      .select("invite_code, share_activity")
      .eq("spotify_id", user.id)
      .single();
    if (error) throw error;

    return NextResponse.json({ inviteCode: data.invite_code, shareActivity: data.share_activity });
  } catch (e: any) {
    console.error("social/me GET:", e);
    return NextResponse.json({ error: e?.message ?? "Server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    if (typeof body.shareActivity !== "boolean") {
      return NextResponse.json({ error: "shareActivity must be true or false." }, { status: 400 });
    }

    const { error } = await supabase
      .from("profiles")
      .update({ share_activity: body.shareActivity })
      .eq("spotify_id", user.id);
    if (error) throw error;

    // Turning sharing off also removes what friends could already see
    if (!body.shareActivity) {
      await supabase.from("shared_plays").delete().eq("user_id", user.id);
      await supabase.from("shared_playlists").delete().eq("user_id", user.id);
    }

    return NextResponse.json({ shareActivity: body.shareActivity });
  } catch (e: any) {
    console.error("social/me PATCH:", e);
    return NextResponse.json({ error: e?.message ?? "Server error" }, { status: 500 });
  }
}