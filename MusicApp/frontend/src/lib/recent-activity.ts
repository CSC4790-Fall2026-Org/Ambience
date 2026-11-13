import { getRecentlyPlayed } from './spotify';
import { getSavedPlaylists } from './saved-playlists';

export type ActivityItem = {
  id: string;
  source: 'self' | 'friend';
  initials: string;
  name: string;
  username: string;
  action: string;
  title: string;
  artist?: string;
  type?: 'song' | 'playlist' | 'played';
  rating?: number;
  reactions?: string[];
  artUrl?: string | null;
  url?: string;
  createdAt: number;
};

// mock data for friends' activity for now
export async function getFriendActivity(): Promise<ActivityItem[]> {
  const now = Date.now();
  return [
    {
      id: 'mock-1', source: 'friend', initials: 'GJ', name: 'Grace Johnson',
      username: '@gracej', action: 'created a playlist', title: 'Playlist Title',
      type: 'playlist', createdAt: now - 1000 * 60 * 30,
    },
    {
      id: 'mock-2', source: 'friend', initials: 'SO', name: 'Sofia Ong',
      username: '@sofiao', action: 'rated a song', title: 'Song Title',
      artist: 'Artist Name', type: 'song', rating: 5,
      reactions: ['❤️', '👍', '🔥', '💃', '👎'], createdAt: now - 1000 * 60 * 90,
    },
    {
      id: 'mock-3', source: 'friend', initials: 'EW', name: 'Emily Walsh',
      username: '@emilyw', action: 'rated a song', title: 'Song Title',
      artist: 'Artist Name', type: 'song', rating: 3,
      reactions: ['❤️', '👍', '🔥', '💃', '👎'], createdAt: now - 1000 * 60 * 180,
    },
  ];
}

async function getOwnPlayActivity(): Promise<ActivityItem[]> {
  try {
    const tracks = await getRecentlyPlayed(20);
    return tracks.slice(0, 5).map((t) => ({
      id: `play-${t.id}`,
      source: 'self' as const,
      initials: 'ME',
      name: 'You',
      username: '',
      action: 'listened to a song',
      title: t.title,
      artist: t.artist,
      type: 'played' as const,
      artUrl: t.imageUrl,
      url: t.url,
      createdAt: t.playedAt,
    }));
  } catch {
    return [];
  }
}

async function getOwnPlaylistActivity(): Promise<ActivityItem[]> {
  try {
    const playlists = await getSavedPlaylists();
    return playlists.slice(0, 5).map((p) => ({
      id: `playlist-${p.id}`,
      source: 'self' as const,
      initials: 'ME',
      name: 'You',
      username: '',
      action: 'created a playlist',
      title: p.name,
      type: 'playlist' as const,
      artUrl: p.imageUrl,
      url: p.url,
      createdAt: p.createdAt,
    }));
  } catch {
    return [];
  }
}

export async function getActivityFeed(): Promise<ActivityItem[]> {
  const [plays, playlists, friends] = await Promise.all([
    getOwnPlayActivity(),
    getOwnPlaylistActivity(),
    getFriendActivity(),
  ]);
  return [...plays, ...playlists, ...friends].sort((a, b) => b.createdAt - a.createdAt);
}