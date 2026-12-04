
import * as AuthSession from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';

const CLIENT_ID = '1c4fe76c8b8a47878276c01e2f535d10';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const discovery = {
  authorizationEndpoint: 'https://accounts.spotify.com/authorize',
  tokenEndpoint: TOKEN_URL,
};

export async function saveTokens(t: AuthSession.TokenResponse) {
  await SecureStore.setItemAsync('spotify_access', t.accessToken);
  if (t.refreshToken) await SecureStore.setItemAsync('spotify_refresh', t.refreshToken);
  const expiresAt = Date.now() + (t.expiresIn ?? 3600) * 1000;
  await SecureStore.setItemAsync('spotify_expires_at', String(expiresAt));
}

// returns a valid access token, refreshing it if it's about to expire
// null = not connected
export async function getValidToken(): Promise<string | null> {
  const access = await SecureStore.getItemAsync('spotify_access');
  const refresh = await SecureStore.getItemAsync('spotify_refresh');
  const expiresAt = Number(
    await SecureStore.getItemAsync('spotify_expires_at')
  ) || 0;

  if (access && expiresAt > Date.now() + 60_000) {
    return access;
  }

  if (!refresh) {
    return null; // not connected yet, which is a normal state
  }

  try {
    const fresh = await AuthSession.refreshAsync(
      {
        clientId: CLIENT_ID,
        refreshToken: refresh,
      },
      discovery
    );

    await saveTokens(fresh);

    if (!fresh.refreshToken) {
      await SecureStore.setItemAsync('spotify_refresh', refresh);
    }

    return fresh.accessToken;
  } catch (error) {
    console.error('Spotify refresh failed:', error);
    return null;
  }
}

async function spotify(path: string, init: RequestInit = {}) {
  const token = await getValidToken();
  if (!token) throw new Error('Spotify is not connected. Connect it from the Profile screen.');

  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error?.message ?? `Spotify error ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export async function getMySpotifyId(): Promise<string> {
  const me = await spotify('/me');
  return me.id;
}

async function findTrack(
  title: string,
  artist: string
): Promise<{ uri: string; imageUrl: string | null } | null> {
  const queries = [`track:${title} artist:${artist}`, `${title} ${artist}`];
  for (const q of queries) {
    const data = await spotify(`/search?q=${encodeURIComponent(q)}&type=track&limit=1`);
    const t = data?.tracks?.items?.[0];
    if (t?.uri) {
      return {
        uri: t.uri,
        imageUrl: t.album?.images?.[1]?.url ?? t.album?.images?.[0]?.url ?? null,
      };
    }
  }
  return null;
}

export type Song = { title: string; artist: string };

//get recently played songs
export type RecentTrack = {
  id: string;
  title: string;
  artist: string;
  imageUrl: string | null;
  url?: string;
  playedAt: string;
};

export async function getRecentlyPlayed(limit = 20): Promise<RecentTrack[]> {
  const data = await spotify(`/me/player/recently-played?limit=${limit}`);
  if (!data?.items) return []; // a 204 (nothing played yet) comes back as null

  const seen = new Set<string>();
  const tracks: RecentTrack[] = [];

  for (const item of data.items) {
    const t = item.track;
    if (!t || seen.has(t.id)) continue;
    seen.add(t.id);
    tracks.push({
      id: t.id,
      title: t.name,
      artist: (t.artists ?? []).map((a: any) => a.name).join(', '),
      imageUrl: t.album?.images?.[1]?.url ?? t.album?.images?.[0]?.url ?? null,
      url: t.external_urls?.spotify,
      playedAt: item.played_at,
    });
  }
  return tracks;
}

export async function clearTokens() {
  await SecureStore.deleteItemAsync('spotify_access');
  await SecureStore.deleteItemAsync('spotify_refresh');
  await SecureStore.deleteItemAsync('spotify_expires_at');
}

export async function createPlaylistFromSongs(name: string, description: string, songs: Song[]) {
  const found = (await Promise.all(songs.map((s) => findTrack(s.title, s.artist)))).filter(
    (f): f is { uri: string; imageUrl: string | null } => !!f
  );
  if (found.length === 0) throw new Error('None of the songs could be found on Spotify.');
  const uris = found.map((f) => f.uri);

  const playlist = await spotify('/me/playlists', {
    method: 'POST',
    body: JSON.stringify({ name, description, public: false }),
  });

  await spotify(`/playlists/${playlist.id}/items`, {
    method: 'POST',
    body: JSON.stringify({ uris }),
  });

  const url = playlist.external_urls?.spotify as string;

  return { url, added: uris.length, missed: songs.length - uris.length };
}

//playlists linked to spotify
export type MyPlaylist = {
  id: string;
  name: string;
  url: string;
  imageUrl: string | null;
};

// Playlists on the linked Spotify account that this user owns
export async function getMyPlaylists(myId: string, max = 30): Promise<MyPlaylist[]> {
  const out: MyPlaylist[] = [];
  const seen = new Set<string>();
  let offset = 0;

  while (out.length < max && offset < 200) {
    const data = await spotify(`/me/playlists?limit=50&offset=${offset}`);
    const items: any[] = data?.items ?? [];

    for (const p of items) {
      // Skip playlists the user only follows, and any playlist Spotify returned twice
      if (!p || p.owner?.id !== myId || seen.has(p.id)) continue;
      seen.add(p.id);
      out.push({
        id: p.id,
        name: p.name,
        url: p.external_urls?.spotify,
        imageUrl: p.images?.[0]?.url ?? null,
      });
    }
    if (!data?.next || items.length === 0) break;
    offset += 50;
  }
  return out.slice(0, max);
}
