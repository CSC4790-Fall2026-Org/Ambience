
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
    console.error('Spotify: No refresh token available.');
    return null;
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

async function findTrackUri(title: string, artist: string): Promise<string | null> {
  const queries = [`track:${title} artist:${artist}`, `${title} ${artist}`];
  for (const q of queries) {
    const data = await spotify(`/search?q=${encodeURIComponent(q)}&type=track&limit=1`);
    const uri = data?.tracks?.items?.[0]?.uri;
    if (uri) return uri;
  }
  return null;
}

export type Song = { title: string; artist: string };

export async function createPlaylistFromSongs(name: string, description: string, songs: Song[]) {
  const uris = (await Promise.all(songs.map((s) => findTrackUri(s.title, s.artist)))).filter(
    (u): u is string => !!u
  );
  if (uris.length === 0) throw new Error('None of the songs could be found on Spotify.');

  const playlist = await spotify('/me/playlists', {
    method: 'POST',
    body: JSON.stringify({ name, description, public: false }),
  });

  // api now uses '/items' (renamed from /tracks)
  await spotify(`/playlists/${playlist.id}/items`, {
    method: 'POST',
    body: JSON.stringify({ uris }),
  });

  return {
    url: playlist.external_urls?.spotify as string,
    added: uris.length,
    missed: songs.length - uris.length,
  };
}
