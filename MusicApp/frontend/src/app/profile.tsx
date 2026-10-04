import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { Header } from '@/components/header';
import { ProfilePic } from '@/components/profile-pic';

//playlist fills as [bottom, top] -- figma uses angular gradients which React Native can't draw so these are vertical gradients
const tileGradients = [
  ['#CAB2F3', '#A7D0FF'] as const,
  ['#D5A4F2', '#BEDCFF'] as const,
  ['#FDE6FF', '#D5A4F2'] as const,
];

type Tile = { gradient: number; stars?: number };

//hardcoded/filler data until backend connects
const user = {
  initials: 'YN',
  colorIndex: 3,
  name: 'You',
  username: '@your_username',
};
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

//a user's own profile -- opened from the profile button in the header
export default function ProfileScreen() {
  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      bounces={false}
      overScrollMode="never"
    >
      <Header />

      {/* Profile */}
      <View style={styles.profileRow}>
        <ProfilePic initials={user.initials} colorIndex={user.colorIndex} size={71} />
        <View style={styles.profileText}>
          <Text style={styles.name} numberOfLines={1}>
            {user.name}
          </Text>
          <Text style={styles.username}>{user.username}</Text>
        </View>

        {/* TODO: open a settings menu */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={styles.menuButton}
        >
          <Ionicons name="ellipsis-horizontal" size={20} color="#4491E9" />
        </Pressable>
      </View>

      {/* Playlists */}
      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>Playlists</Text>
      <TileRow tiles={playlists} />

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
  //copied style from the add friend button on the friends page
  menuButton: {
    alignSelf: 'center',
    width: 36,
    height: 36,
    marginRight: 33,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#C9E2FF',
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
});