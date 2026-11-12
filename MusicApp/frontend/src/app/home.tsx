import { Text, View, ScrollView, StyleSheet, Pressable, Image, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Header } from '@/components/header';
import { useRouter, useFocusEffect } from 'expo-router';
import { getRecentlyPlayed, RecentTrack } from '@/lib/spotify';
import { useCallback, useState } from 'react';
import { getActivityFeed, type ActivityItem } from '../lib/recent-activity';

function timeAgo(ms: number): string {
  const mins = Math.floor((Date.now() - ms) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function HomeScreen() {
    const router = useRouter();
    const [feed, setFeed] = useState<ActivityItem[]>([]);
    const [feedLoaded, setFeedLoaded] = useState(false);

    useFocusEffect(
      useCallback(() => {
        let cancelled = false;
        getActivityFeed()
          .then((items) => { if (!cancelled) setFeed(items); })
          .catch((e) => console.warn('Activity feed failed:', e))
          .finally(() => { if (!cancelled) setFeedLoaded(true); });
        return () => { cancelled = true; };
      }, [])
    );

    const vibeSuggestions = [
      { label: 'cozy, focused\nplaylist for\nstudying', vibe: 'cozy, focused playlist for studying' },
      { label: 'fun, upbeat\nplaylist for a\nparty', vibe: 'fun, upbeat playlist for a party' },
      { label: 'energetic, upbeat\nplaylist for going\non a run', vibe: 'energetic, upbeat playlist for going on a run' },
      { label: 'motivational, fun\nplaylist for going\non a hike', vibe: 'motivational, fun playlist for going on a hike' },
    ];
    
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
        {feedLoaded && feed.length === 0 && (
          <Text style={styles.emptyNote}>
            Nothing here yet. Make a playlist or connect Spotify to get started.
          </Text>
        )}

        {feed.map((item) => (
          <View style={styles.activityItem} key={item.id}>
            <View style={styles.profilePic}>
              <Text style={styles.profileInitials}>{item.initials}</Text>
            </View>

            <View style={styles.activityHeader}>
              <Text style={styles.activityText}>
                <Text style={styles.friendName}>{item.name}</Text>{' '}
                <Text style={styles.activityAction}>{item.action}</Text>
              </Text>
              <Text style={styles.username}>
                {[item.username, timeAgo(item.createdAt)].filter(Boolean).join(' · ')}
              </Text>
            </View>

            <Pressable
              disabled={!item.url}
              onPress={() => item.url && Linking.openURL(item.url)}
              style={({ pressed }) => pressed && { opacity: 0.8 }}
            >
              {item.artUrl ? (
                <Image source={{ uri: item.artUrl }} style={styles.activityImage} />
              ) : (
                <LinearGradient
                  colors={['#F2E6FF', '#C8E9FF', '#F2E6FF']}
                  start={{ x: 0.1, y: 0.8 }}
                  end={{ x: 0.9, y: 0.2 }}
                  style={styles.activityImage}
                />
              )}
            </Pressable>

            <View style={styles.trackInfo}>
              <View style={styles.trackText}>
                <Text style={styles.activityTitle}>{item.title}</Text>
                {!!item.artist && <Text style={styles.artistName}>{item.artist}</Text>}
              </View>
              {item.type === 'song' && (
                <View style={styles.starRating}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Text key={i} style={[styles.star, i >= (item.rating ?? 0) && styles.emptyStar]}>
                      ★
                    </Text>
                  ))}
                </View>
              )}
            </View>

            {item.type === 'song' && (
              <View style={styles.reactionBar}>
                <Text style={styles.reactLabel}>React:</Text>
                {item.reactions?.map((emoji, i) => (
                  <Text key={i} style={styles.reactionEmoji}>{emoji}</Text>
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
    marginTop: 50,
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
