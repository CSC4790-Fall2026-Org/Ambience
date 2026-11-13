import { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Feather, Ionicons } from '@expo/vector-icons';
import { FriendInvite } from '../components/friend-invite'
import { Header } from '@/components/header';
import { ProfilePic } from '@/components/profile-pic';
import { getFeed, type Friend } from '../lib/social';

//hardcoded/filler data until the backend is connected
const placeholderFriends = [
  'GJ', 'SO', 'EW', 'JD', 'TS', 'HS',
  'OR', 'SC', 'KH', 'JS', 'SV', 'CE',
  'JS', 'OP', 'BS', 'EB', 'AJ', 'AC',
];

export default function FriendsScreen() {
  const [search, setSearch] = useState('');

  const [friends, setFriends] = useState<Friend[]>([]);
const [loaded, setLoaded] = useState(false);

const loadFriends = useCallback(async () => {
  try {
    setFriends((await getFeed()).friends);
  } catch (e) {
    console.log('Could not load friends:', e);
  } finally {
    setLoaded(true);
  }
}, []);

// Refresh every time the Friends tab comes into view
useFocusEffect(
  useCallback(() => {
    loadFriends();
  }, [loadFriends])
);

const visibleFriends = friends.filter((f) =>
  f.displayName.toLowerCase().includes(search.trim().toLowerCase())
);

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      bounces={false}
      overScrollMode="never"
    >
      <Header />

      {/* Title */}
      <View style={styles.titleRow}>
        <Text style={styles.title}>Friends</Text>
        <Pressable style={styles.addFriendButton}>
          <Feather name="user-plus" size={20} color="#4491E9" />
        </Pressable>
      </View>

      <FriendInvite onFriendAdded={loadFriends} />

      {/* Search */}
      <View style={styles.searchField}>
        <Ionicons name="search" size={16} color="#9267DC" />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search your friends"
          placeholderTextColor="#9267DC"
          selectionColor="#9267DC"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        <Pressable onPress={() => setSearch('')} hitSlop={12}>
          <Ionicons name="close-circle" size={16} color="#9267DC" />
        </Pressable>
      </View>

      {/* Friends */}
      {friends.length > 0 && visibleFriends.length === 0 && (
        <Text style={styles.emptyText}>No friends match "{search}".</Text>
      )}

      {visibleFriends.map((f, index) => (
        <Pressable
          key={f.id}
          onPress={() =>
            router.push({
              pathname: '/friend-profile',
              params: {
                id: f.id,
                initials: f.displayName.slice(0, 2).toUpperCase(),
                colorIndex: index,
                name: f.displayName,
                username: `@${f.id}`,
                avatarUrl: f.avatarUrl ?? '',
              },
            })
          }
          style={({ pressed }) => [styles.friendRow, pressed && styles.pressed]}
        >
          {f.avatarUrl ? (
            <Image source={{ uri: f.avatarUrl }} style={styles.friendAvatar} />
          ) : (
            <ProfilePic initials={f.displayName.slice(0, 2).toUpperCase()} colorIndex={index} />
          )}

          <View style={styles.friendInfo}>
            <Text style={styles.friendName} numberOfLines={1}>{f.displayName}</Text>
            <Text style={styles.username} numberOfLines={1}>@{f.id}</Text>
          </View>
        </Pressable>
      ))}
            {/* Placeholder friends (filler) */}
            {search.trim() === '' &&
              placeholderFriends.map((initials, index) => (
                <Pressable
                  key={`placeholder-${index}`}
                  onPress={() =>
                    router.push({
                      pathname: '/friend-profile',
                      params: {
                        initials,
                        colorIndex: index,
                        name: 'Friend Name',
                        username: '@username',
                      },
                    })
                  }
                  style={({ pressed }) => [styles.friendRow, pressed && styles.pressed]}
                >
                  <ProfilePic initials={initials} colorIndex={index} />

                  <View style={styles.friendInfo}>
                    <Text style={styles.friendName}>Friend Name</Text>
                    <Text style={styles.username}>@username</Text>
                  </View>
                </Pressable>
              ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    backgroundColor: '#F8F8FF',
  },
  container: {
    //124 to clear the 100px tab bar
    paddingBottom: 124,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 22,
    paddingRight: 33,
    marginTop: 4,
  },
  title: {
    fontFamily: 'IntelOneMono',
    fontSize: 32,
    lineHeight: 44,
    color: '#4491E9',
  },
  addFriendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#C9E2FF',
  },

  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    marginHorizontal: 24,
    marginTop: 13,
    marginBottom: 7.5,
    paddingHorizontal: 8,
    gap: 4,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.08)',
  },
  searchInput: {
    flex: 1,
    height: '100%',
    padding: 0,
    fontSize: 13,
    fontWeight: '500',
    color: '#9267DC',
  },

  //the 64px profile pics repeat every 89px so each row adds 12.5px above and below
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 29,
    paddingVertical: 12.5,
  },
  pressed: {
    opacity: 0.6,
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    lineHeight: 22,
    color: '#1A1A1A',
  },
  username: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 15,
    color: '#5D5D5D',
  },
  friendAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#DCE6FF',
  },
  emptyText: {
    marginHorizontal: 29,
    marginTop: 12,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#4491E9',
  },
});