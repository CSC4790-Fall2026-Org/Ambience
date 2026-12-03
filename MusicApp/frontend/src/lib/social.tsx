import { getApiUrl } from './api';
import { getValidToken, getRecentlyPlayed, getMyPlaylists, getMySpotifyId, type MyPlaylist } from './spotify';

export type Friend = { id: string; displayName: string; avatarUrl: string | null };

export type FriendPlay = {
  trackId: string;
  title: string;
  artist: string;
  imageUrl: string | null;
  url: string | null;
  playedAt: string;
};

export type FriendPlaylist = { id: string; name: string; url: string | null; imageUrl: string | null };

export type FriendProfile = {
  profile: { id: string; displayName: string; avatarUrl: string | null; sharing: boolean };
  plays: FriendPlay[];
  playlists: FriendPlaylist[];
};

export const getFriendProfile = (id: string): Promise<FriendProfile> =>
  api(`/friend/${encodeURIComponent(id)}`);

export type FeedItem = {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  trackId: string;
  title: string;
  artist: string;
  imageUrl: string | null;
  url: string | null;
  playedAt: string;
};

export type PlaylistFeedItem = {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  playlistId: string;
  name: string;
  url: string | null;
  imageUrl: string | null;
  addedAt: string;
};

async function api(path: string, init: RequestInit = {}) {
  const token = await getValidToken();
  if (!token) throw new Error('Connect Spotify first.');

  const res = await fetch(`${getApiUrl()}/api/social${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}

export const getMe = (): Promise<{ inviteCode: string; shareActivity: boolean }> => api('/me');

export const setSharing = (shareActivity: boolean) =>
  api('/me', { method: 'PATCH', body: JSON.stringify({ shareActivity }) });

export const addFriend = (code: string): Promise<{ friend: Friend }> =>
  api('/friends', { method: 'POST', body: JSON.stringify({ code }) });

export const getFeed = (): Promise<{ friends: Friend[]; items: FeedItem[]; playlists: PlaylistFeedItem[] }> =>
  api('/feed');

// Publishes my recent plays and playlists for friends
export async function syncMyPlays() {
  const tracks = await getRecentlyPlayed(20);

  let playlists: MyPlaylist[] | undefined;
  try {
    playlists = await getMyPlaylists(await getMySpotifyId());
  } catch {
    // e.g. playlist permission not granted yet: skip, plays still sync
  }

  return api('/sync', { method: 'POST', body: JSON.stringify({ tracks, playlists }) });
}