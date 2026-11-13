import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';

import { Header } from '@/components/header';
import { ProfilePic } from '@/components/profile-pic';
import { getFriendProfile, type FriendProfile } from '../lib/social';

//playlist fills as [bottom, top] -- figma uses angular gradients which React Native can't draw so these are vertical gradients
const tileGradients = [
  ['#CAB2F3', '#A7D0FF'] as const,
  ['#D5A4F2', '#BEDCFF'] as const,
  ['#FDE6FF', '#D5A4F2'] as const,
];

type Tile = { gradient: number; stars?: number };

//hardcoded/filler data until backend connects
const playlists: Tile[] = [
  { gradient: 0 },
  { gradient: 1 },
  { gradient: 2 },
  { gradient: 1 },
  { gradient: 0 },
];
const ratings: Tile[] = [
  { gradient: 0, stars: 5 },
  { gradient: 1, stars: 3 },
  { gradient: 2, stars: 4 },
  { gradient: 1, stars: 3 },
  { gradient: 0, stars: 5 },
];

//horizontally scrolling row of covers (also made sure stars only show when a tile has a rating)
function TileRow({ tiles }: { tiles: Tile[] }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.tileRowScroll}
      contentContainerStyle={styles.tileRow}
    >
      {tiles.map((tile, index) => (
        <View style={styles.tile} key={index}>
          <View style={styles.tileShadow}>
            <LinearGradient
              colors={tileGradients[tile.gradient]}
              start={{ x: 0.5, y: 1 }}
              end={{ x: 0.5, y: 0 }}
              style={styles.tileCover}
            />
          </View>
          <Text style={styles.tileTitle}>Title</Text>
          {tile.stars !== undefined && (
            <View style={styles.stars}>
              {Array.from({ length: tile.stars }, (_, i) => (
                <Ionicons key={i} name="star" size={11} color="#FFDA74" />
              ))}
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

type LiveTile = {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string | null;
  url: string | null;
};

//row for real data from a friend (album/playlist art, taps open Spotify)
function LiveRow({ tiles }: { tiles: LiveTile[] }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.tileRowScroll}
      contentContainerStyle={styles.tileRow}
    >
      {tiles.map((t, index) => (
        <Pressable
          key={t.id}
          style={styles.liveTile}
          disabled={!t.url}
          onPress={() => t.url && Linking.openURL(t.url)}
        >
          <View style={styles.tileShadow}>
            {t.imageUrl ? (
              <Image source={{ uri: t.imageUrl }} style={styles.tileCover} />
            ) : (
              <LinearGradient
                colors={tileGradients[index % tileGradients.length]}
                start={{ x: 0.5, y: 1 }}
                end={{ x: 0.5, y: 0 }}
                style={styles.tileCover}
              />
            )}
          </View>
          <Text style={[styles.tileTitle, styles.tileText]} numberOfLines={1}>
            {t.title}
          </Text>
          {!!t.subtitle && (
            <Text style={styles.tileSub} numberOfLines={1}>
              {t.subtitle}
            </Text>
          )}
        </Pressable>
      ))}
    </ScrollView>
  );
}

//a friend's profile -- opened by clicking a friend in the friends list
export default function FriendProfileScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    initials?: string;
    colorIndex?: string;
    name?: string;
    username?: string;
    avatarUrl?: string;
  }>();

  const [data, setData] = useState<FriendProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  //load the friend's real profile (sample friends have no id, so skip)
  useFocusEffect(
    useCallback(() => {
      if (!params.id) {
        setLoaded(true);
        return;
      }
      let cancelled = false;
      getFriendProfile(params.id)
        .then((d) => {
          if (!cancelled) {
            setData(d);
            setError(null);
          }
        })
        .catch((e) => {
          if (!cancelled) setError(e.message);
        })
        .finally(() => {
          if (!cancelled) setLoaded(true);
        });
      return () => {
        cancelled = true;
      };
    }, [params.id])
  );

  const initials = params.initials ?? 'GJ';
  const colorIndex = Number(params.colorIndex ?? 0);
  const name = data?.profile.displayName ?? params.name ?? 'Name';
  const username = params.username ?? '@username';
  const avatarUrl = data?.profile.avatarUrl ?? (params.avatarUrl || null);
  const sharing = data?.profile.sharing ?? true;

  const playlistTiles: LiveTile[] = (data?.playlists ?? []).map((p) => ({
    id: p.id,
    title: p.name,
    imageUrl: p.imageUrl,
    url: p.url,
  }));
  const playTiles: LiveTile[] = (data?.plays ?? []).map((p) => ({
    id: p.trackId,
    title: p.title,
    subtitle: p.artist,
    imageUrl: p.imageUrl,
    url: p.url,
  }));

  const showLive = !!params.id && loaded && !error && sharing;

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      bounces={false}
      overScrollMode="never"
    >
      <Header onBack={() => router.navigate('/friends')} />

      {/* Profile */}
      <View style={styles.profileRow}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        ) : (
          <ProfilePic initials={initials} colorIndex={colorIndex} size={71} />
        )}
        <View style={styles.profileText}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.username} numberOfLines={1}>
            {username}
          </Text>
        </View>
      </View>

      {/* Playlists */}
      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>Playlists</Text>
      {!params.id ? (
        <TileRow tiles={playlists} />
      ) : error ? (
        <Text style={styles.note}>{error}</Text>
      ) : !loaded ? null : !sharing ? (
        <Text style={styles.note}>{name} isn't sharing their activity.</Text>
      ) : playlistTiles.length === 0 ? (
        <Text style={styles.note}>No playlists shared yet.</Text>
      ) : (
        <LiveRow tiles={playlistTiles} />
      )}

      {/* Recently Played (real friends only) */}
      {showLive && (
        <>
          <View style={styles.divider} />
          <Text style={styles.sectionTitle}>Recently Played</Text>
          {playTiles.length === 0 ? (
            <Text style={styles.note}>Nothing played recently.</Text>
          ) : (
            <LiveRow tiles={playTiles} />
          )}
        </>
      )}

      {/* Recent Ratings */}
      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>Recent Ratings</Text>
      <TileRow tiles={ratings} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    backgroundColor: '#F8F8FF',
  },
  container: {
    //124 to account for the 100px tab bar height
    paddingBottom: 124,
  },

  //profile pic is 33px below the header + 46px from the left -- estimates from figma
  profileRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 26,
    marginTop: 33,
    marginBottom: 33,
    paddingLeft: 46,
  },
  profileText: {
    flex: 1,
    marginTop: -2,
  },
  name: {
    fontFamily: 'IntelOneMono',
    fontSize: 32,
    lineHeight: 44,
    color: '#4491E9',
  },
  username: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 15,
    color: '#4491E9',
  },

  divider: {
    height: 1,
    marginHorizontal: 13,
    backgroundColor: '#BEDCFF',
  },
  sectionTitle: {
    marginTop: 8,
    marginLeft: 32,
    fontFamily: 'IntelOneMono',
    fontSize: 24,
    lineHeight: 33,
    color: '#4491E9',
  },

  //95px covers, 17px apart, starting 32px from the left -- all estimates from figma
  tileRowScroll: {
    flexGrow: 0,
    marginTop: 18,
  },
  tileRow: {
    gap: 17,
    paddingHorizontal: 32,
  },
  tile: {
    width: 95,
    height: 137,
    alignItems: 'center',
  },
  tileShadow: {
    width: 95,
    height: 95,
    backgroundColor: '#FFFFFF',
    boxShadow: '0 4px 10px rgba(0, 0, 0, 0.12)',
  },
  tileCover: {
    width: 95,
    height: 95,
  },
  tileTitle: {
    marginTop: 12,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 15,
    color: '#1A1A1A',
  },
  stars: {
    flexDirection: 'row',
    marginTop: 4,
  },
  avatar: {
    width: 71,
    height: 71,
    borderRadius: 36,
    backgroundColor: '#C9E2FF',
  },
  //taller than `tile` so the artist line under the title isn't cut off
  liveTile: {
    width: 95,
    height: 160,
    alignItems: 'center',
  },
  tileText: {
    width: 95,
    textAlign: 'center',
  },
  tileSub: {
    width: 95,
    textAlign: 'center',
    marginTop: 2,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 14,
    color: '#4491E9',
  },
  note: {
    marginHorizontal: 32,
    marginTop: 12,
    marginBottom: 12,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#4491E9',
  },
});