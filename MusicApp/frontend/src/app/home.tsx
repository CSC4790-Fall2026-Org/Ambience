import { Text, View, ScrollView, StyleSheet, Pressable, Image, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Header } from '@/components/header';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { getFeed, syncMyPlays, type FeedItem, type PlaylistFeedItem } from '../lib/social';

function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

type ActivityCard = {
  key: string;
  userId?: string;
  initials: string;
  avatarUrl?: string | null;
  name: string;
  username: string;
  action: string;
  title: string;
  artist?: string;
  imageUrl?: string | null;
  url?: string | null;
  type?: 'song' | 'play' | 'playlist';
  at?: number;
  rating?: number;
  reactions?: string[];
};

const vibeSuggestions = [
  { label: 'cozy, focused\nplaylist for\nstudying', vibe: 'cozy, focused playlist for studying' },
  { label: 'fun, upbeat\nplaylist for a\nparty', vibe: 'fun, upbeat playlist for a party' },
  { label: 'energetic, upbeat\nplaylist for going\non a run', vibe: 'energetic, upbeat playlist for going on a run' },
  { label: 'motivational, fun\nplaylist for going\non a hike', vibe: 'motivational, fun playlist for going on a hike' },
];


export default function HomeScreen() {
  const router = useRouter();
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [playlistFeed, setPlaylistFeed] = useState<PlaylistFeedItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        try {
          const { items, playlists } = await getFeed();
          if (!cancelled) {
            setFeed(items);
            setPlaylistFeed(playlists ?? []);
          }
        } catch (e) {
          console.log('Friend feed unavailable:', e);
        }
        // Publish my own recent plays for friends (a failure here shouldn't hide the feed)
        try {
          await syncMyPlays();
        } catch (e) {
          console.log('Could not publish plays:', e);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [])
  );

  // Real friend plays first, then the placeholder cards
  const playCards: ActivityCard[] = feed.map((f) => ({
    key: `${f.userId}-${f.trackId}`,
    initials: f.displayName.slice(0, 2).toUpperCase(),
    avatarUrl: f.avatarUrl,
    name: f.displayName,
    username: timeAgo(f.playedAt),
    action: 'listened to',
    title: f.title,
    artist: f.artist,
    imageUrl: f.imageUrl,
    url: f.url,
    type: 'play',
    at: new Date(f.playedAt).getTime(),
  }));

  const playlistCards: ActivityCard[] = playlistFeed.map((p) => ({
    key: `pl-${p.userId}-${p.playlistId}`,
    initials: p.displayName.slice(0, 2).toUpperCase(),
    avatarUrl: p.avatarUrl,
    name: p.displayName,
    username: timeAgo(p.addedAt),
    action: 'added a playlist',
    title: p.name,
    imageUrl: p.imageUrl,
    url: p.url,
    type: 'playlist',
    at: new Date(p.addedAt).getTime(),
  }));

  // Newest first, then the placeholder cards
  const realActivity = [...playCards, ...playlistCards].sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  const items = [...realActivity];

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
      <Header />
      <Text style={styles.suggestedPromptsTitle}>Made For You</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.playlistSuggestionsRow}>
        {vibeSuggestions.map((s) => (
          <Pressable
            key={s.vibe}
            onPress={() =>
              router.push({
                pathname: '/create-playlist',
                params: { vibe: s.vibe, t: String(Date.now()) },
              })
            }
            style={({ pressed }) => pressed && { opacity: 0.7 }}
          >
            <LinearGradient
              colors={['#FDE6FF', '#DCECFF', '#FDE6FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.playlistSuggestions}
            >
              <Text style={styles.playlistSuggestionsText}>{s.label}</Text>
            </LinearGradient>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={styles.recentActivityTitle}>Recent Activity</Text>

      <View style={styles.activityFeed}>
        {items.map((activity, index) => (
          <View style={styles.activityItem} key={activity.key}>
            {/* Profile Picture */}
            <Pressable
            disabled={!activity.userId} // this disables the pressable for mock data since they don't have a user id
            onPress={() =>
              router.push({
                pathname: '/friend-profile',
                params: {
                  id: activity.userId,
                  initials: activity.initials,
                  colorIndex: index,
                  name: activity.name,
                  username: `@${activity.userId}`,
                  avatarUrl: activity.avatarUrl ?? '',
                },
              })
            }
            style={({ pressed }) => pressed && { opacity: 0.7 }}
            >
              <View style={styles.profilePic}>
                {activity.avatarUrl ? (
                  <Image source={{ uri: activity.avatarUrl }} style={{ width: 49, height: 49, borderRadius: 25 }} />
                ) : (
                  <Text style={styles.profileInitials}>{activity.initials}</Text>
                )}
              </View>

              {/* Name and Description */}
              <View style={styles.activityHeader}>
                <Text style={styles.activityText}>
                  <Text style={styles.friendName}>{activity.name}</Text>{' '}
                  <Text style={styles.activityAction}>{activity.action}</Text>
                </Text>
                <Text style={styles.username}>{activity.username}</Text>
              </View>
            </Pressable>

            {/* Playlist/Song Image (opens Spotify when there's a link) */}
            <Pressable
              disabled={!activity.url}
              onPress={() => activity.url && Linking.openURL(activity.url)}
              style={({ pressed }) => pressed && { opacity: 0.8 }}
            >
              {activity.imageUrl ? (
                <Image source={{ uri: activity.imageUrl }} style={styles.activityImage} />
              ) : (
                <LinearGradient
                  colors={['#F2E6FF', '#C8E9FF', '#F2E6FF']}
                  start={{ x: 0.1, y: 0.8 }}
                  end={{ x: 0.9, y: 0.2 }}
                  style={styles.activityImage}
                />
              )}
            </Pressable>

            {/* Title, artist, and star rating */}
            <View style={styles.trackInfo}>
              <View style={styles.trackText}>
                <Text style={styles.activityTitle}>{activity.title}</Text>
                {!!activity.artist && <Text style={styles.artistName}>{activity.artist}</Text>}
              </View>
              {activity.type === 'song' && (
                <View style={styles.starRating}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Text
                      key={index}
                      style={[styles.star, index >= (activity.rating ?? 0) && styles.emptyStar]}
                    >
                      ★
                    </Text>
                  ))}
                </View>
              )}
            </View>

            {/* Reactions For Songs */}
            {activity.type === 'song' && (
              <View style={styles.reactionBar}>
                <Text style={styles.reactLabel}>React:</Text>
                {activity.reactions?.map((emoji, index) => (
                  <Text key={index} style={styles.reactionEmoji}>
                    {emoji}
                  </Text>
                ))}
              </View>
            )}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F8F8FF',
    paddingBottom: 90,
  },
  scrollView: {
    backgroundColor: '#F8F8FF',
  },
  suggestedPromptsTitle: {
    marginLeft: 26,
    marginTop: 20,
    fontFamily: 'Intel One Mono',
    fontStyle: 'normal',
    fontWeight: 400,
    fontSize: 28,
    lineHeight: 44,
    color: '#4491E9',
  },
  playlistSuggestionsRow: {
    paddingTop: 28,
    paddingLeft: 28,
    paddingRight: 48,
    gap: 32,
  },
  playlistSuggestions: {
    width: 123,
    height: 79,
    flexGrow: 0,
    borderWidth: 1,
    borderColor: '#C9A5FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playlistSuggestionsText: {
    textAlign: 'center',
    color: '#5F5F5F',
    fontSize: 14,
  },
  recentActivityTitle: {
    marginLeft: 26,
    marginTop: 35,
    fontFamily: 'Intel One Mono',
    fontStyle: 'normal',
    fontWeight: 400,
    fontSize: 28,
    lineHeight: 44,
    color: '#4491E9',
  },
  activityFeed: {
    marginTop: 28,
    paddingHorizontal: 39,
  },
  activityItem: {
    marginBottom: 55,
  },
  profilePic: {
    width: 49,
    height: 49,
    borderRadius: 25,
    backgroundColor: '#DCE6FF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#B8B8B8',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  profileInitials: {
    fontFamily: 'Inter',
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  activityHeader: {
    position: 'absolute',
    left: 62,
    top: 2,
    width: 237,
  },
  activityText: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 18,
    color: '#5D5D5D',
  },
  friendName: {
    fontWeight: '700',
    color: '#1A1A1A',
  },
  activityAction: {
    fontWeight: '400',
    color: '#5D5D5D',
  },
  username: {
    marginTop: 1,
    fontFamily: 'Inter',
    fontSize: 13,
    lineHeight: 15,
    color: '#5D5D5D',
  },
  activityImage: {
    width: 273,
    height: 273,
    marginLeft: 25,
    marginTop: 30,
  },
  activityTitle: {
    marginLeft: 25,
    marginTop: 12,
    fontFamily: 'Inter',
    fontSize: 20,
    fontWeight: '700',
    color: '#5D5D5D',
  },
  trackInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    width: 383,
  },
  trackText: {
    flexShrink: 1,
  },
  artistName: {
    fontFamily: 'Inter',
    fontSize: 16,
    color: '#5D5D5D',
    marginLeft: 25,
    marginTop: 1,
  },
  starRating: {
    flexDirection: 'row',
    marginRight: 83,
    marginTop: 10,
  },
  star: {
    fontSize: 23,
    color: '#FFD166',
    lineHeight: 26,
  },
  emptyStar: {
    color: '#D8D8D8',
  },
  reactionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginLeft: 25,
    marginTop: 20,
    paddingVertical: 7,
    paddingHorizontal: 10,
    backgroundColor: '#E9E5FF',
    borderRadius: 18,
    gap: 10,
  },
  reactLabel: {
    fontFamily: 'Inter',
    fontSize: 16,
    color: '#9267DC',
  },
  reactionEmoji: {
    fontSize: 20,
  },
  emptyNote: {
  fontSize: 14,
  color: '#9267DC',
  },
});
