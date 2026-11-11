import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'musicvibe_playlists';

export type SavedPlaylist = {
  id: string;
  name: string;
  url: string;
  imageUrl: string | null;
  createdAt: number;
};

export async function getSavedPlaylists(): Promise<SavedPlaylist[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function addSavedPlaylist(p: SavedPlaylist) {
  const list = await getSavedPlaylists();
  const next = [p, ...list.filter((x) => x.id !== p.id)].slice(0, 30);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
}