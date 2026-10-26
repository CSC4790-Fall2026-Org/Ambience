import { Text, View, ScrollView, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Header } from '@/components/header';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
    const router = useRouter();

    const activity = [
    {
      initials: 'GJ',
      name: 'Friend Name',
      username: '@username',
      action: 'created a playlist',
      title: 'Playlist Title',
    },
    {
      initials: 'SO',
      name: 'Friend Name',
      username: '@username',
      action: 'rated a song',
      title: 'Song Title',
      artist: 'Artist Name',
      type: 'song',
      rating: 5,
      reactions: ['❤️', '👍', '🔥', '💃', '👎'],
    },
    {
      initials: 'EW',
      name: 'Friend Name',
      username: '@username',
      action: 'rated a song',
      title: 'Song Title',
      artist: 'Artist Name',
      type: 'song',
      rating: 3,
      reactions: ['❤️', '👍', '🔥', '💃', '👎'],
    },
  ];
  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
      <Header />
      <Text style={styles.suggestedPromptsTitle}>Made For You</Text>
      {/* Made For You Text Prompts */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.playlistSuggestionsRow}>
        <LinearGradient
          colors={['#FDE6FF', '#DCECFF', '#FDE6FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.playlistSuggestions}
        >
          <Text style={styles.playlistSuggestionsText}>
            cozy, focused{'\n'}playlist for{'\n'}studying
          </Text>
        </LinearGradient>
        <LinearGradient
          colors={['#FDE6FF', '#DCECFF', '#FDE6FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.playlistSuggestions}
        >
          <Text style={styles.playlistSuggestionsText}>
            fun, upbeat{'\n'}playlist for a{'\n'}party
          </Text>
        </LinearGradient>
        <LinearGradient
          colors={['#FDE6FF', '#DCECFF', '#FDE6FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.playlistSuggestions}
        >
          <Text style={styles.playlistSuggestionsText}>
            energentic, upbeat{'\n'}playlist for going{'\n'}on a run
          </Text>
        </LinearGradient>
      </ScrollView>

      <Text style={styles.recentActivityTitle}>Recent Activity</Text>
      {/* Recent Activity Feed */}
      <View style={styles.activityFeed}>
        {activity.map((activity, index) => (
          <View style={styles.activityItem} key={index}>

            {/* Profile Picture */}
            <View style={styles.profilePic}>
              <Text style={styles.profileInitials}>
                {activity.initials}
              </Text>
            </View>

            {/* Name and Description */}
            <View style={styles.activityHeader}>
              <Text style={styles.activityText}>
                <Text style={styles.friendName}>
                  {activity.name}
                </Text>{' '}
                <Text style={styles.activityAction}>
                  {activity.action}
                </Text>
              </Text>

              <Text style={styles.username}>
                {activity.username}
              </Text>
            </View>

            {/* Playlist/Song Image */}
            <LinearGradient
              colors={['#F2E6FF', '#C8E9FF', '#F2E6FF']}
              start={{ x: 0.1, y: 0.8 }}
              end={{ x: 0.9, y: 0.2 }}
              style={styles.activityImage}
            />

            {/* Title, artist, and star rating */}
            <View style={styles.trackInfo}>
                <View style={styles.trackText}>
                    <Text style={styles.activityTitle}>
                        {activity.title}
                    </Text>
                    {activity.type === 'song' && (
                        <Text style={styles.artistName}>
                            {activity.artist}
                        </Text>
                    )}
                </View>
                {activity.type === 'song' && (
                    <View style={styles.starRating}>
                        {Array.from({ length: 5 }, (_, index) => (
                            <Text key={index} style={[ styles.star, index >= activity.rating && styles.emptyStar, ]} >
                                ★
                            </Text>
                        ))}
                    </View>
                )}
          </View>
          
          {/* Reactions For Songs */}
          {activity.type === 'song' && (
            <View style={styles.reactionBar}>
                <Text style={styles.reactLabel}>
                    React:
                </Text>
                {activity.reactions.map((emoji, index) => (
                    <Text key={index} style={styles.reactionEmoji}>
                        {emoji}
                    </Text> ))}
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
    paddingBottom: 40,
  },
  scrollView: {
    backgroundColor: '#F8F8FF',
  },
  header: {
    width: '100%',
    height: 134,
    backgroundColor: '#E7E6FF',
  },
  tempLogo: {
    width: 163,
    height: 78,
    marginLeft: 0,
    marginTop: 67,
    fontFamily: 'Inter', //fix font, it's not getting applied right now
    fontStyle: 'normal',
    fontWeight: 400,
    fontSize: 36,
    lineHeight: 44,
    textAlign: 'center',
    color: '#9267DC',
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
});
