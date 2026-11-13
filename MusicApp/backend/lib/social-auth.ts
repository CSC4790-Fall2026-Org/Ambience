import { supabase } from "./supabase";

export async function requireUser(request: Request): Promise<{ id: string } | null> {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;

  const res = await fetch("https://api.spotify.com/v1/me", {
    headers: { Authorization: header },
    cache: "no-store",
  });
  if (!res.ok) return null;

  const me = await res.json();

  // Only these columns are written, so invite_code and share_activity are left alone
  const { error } = await supabase.from("profiles").upsert(
    {
      spotify_id: me.id,
      display_name: me.display_name ?? me.id,
      avatar_url: me.images?.[0]?.url ?? null,
    },
    { onConflict: "spotify_id" }
  );
  if (error) throw error;

  return { id: me.id as string };
}