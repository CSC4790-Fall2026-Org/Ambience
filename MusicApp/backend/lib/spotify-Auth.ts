// Confirms the Bearer token is a real Spotify token and returns the profile.
export async function getSpotifyUser(request: Request) {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;

  const res = await fetch("https://api.spotify.com/v1/me", {
    headers: { Authorization: header },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}