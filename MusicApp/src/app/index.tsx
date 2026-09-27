import { Text, View, ScrollView, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Spacing } from '@/constants/theme';

export default function HomeScreen() {
  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.tempLogo}>Logo</Text>
      </View>
      <Text style={styles.suggestedPromptsTitle}>Made For You</Text>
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

});
