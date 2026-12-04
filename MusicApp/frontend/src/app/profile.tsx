import React, { useState, useEffect, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import {
  saveTokens,
  getValidToken,
  getRecentlyPlayed,
  clearTokens,
  getMyPlaylists,
  type RecentTrack,
  type MyPlaylist,
} from '../lib/spotify';
import { Header } from '@/components/header';
import { ProfilePic } from '@/components/profile-pic';
import { router, useFocusEffect } from 'expo-router';
import { useClerk, useAuth } from '@clerk/expo';
import { getApiUrl } from '@/lib/api';

// completes the browser session return more cleanly
WebBrowser.maybeCompleteAuthSession();

const SPOTIFY_CLIENT_ID = '1c4fe76c8b8a47878276c01e2f535d10';

const discovery = {
  authorizationEndpoint: 'https://accounts.spotify.com/authorize',
  tokenEndpoint: 'https://accounts.spotify.com/api/token',
};

// same URI every render (exp://<our-ip>:8081/--/spotify-auth)
const redirectUri = AuthSession.makeRedirectUri({
  scheme: 'musicapp',
  path: 'spotify-auth',
});

const tileGradients = [
  ['#CAB2F3', '#A7D0FF'] as const,
  ['#D5A4F2', '#BEDCFF'] as const,
  ['#FDE6FF', '#D5A4F2'] as const,
];

type Tile = { gradient: number; stars?: number };

const playlists: Tile[] = [
  { gradient: 0 },
  { gradient: 1 },
  { gradient: 2 },
  { gradient: 1 },
  { gradient: 0 },
];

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

function RecentRow({ tracks }: { tracks: RecentTrack[] }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.tileRowScroll}
      contentContainerStyle={styles.tileRow}
    >
      {tracks.map((t) => (
        <Pressable
        key={t.id}
        style={styles.recentTile}
        onPress={() => t.url && Linking.openURL(t.url)}
      >
          <View style={styles.tileShadow}>
            {t.imageUrl ? (
              <Image source={{ uri: t.imageUrl }} style={styles.tileCover} />
            ) : (
              <LinearGradient
                colors={tileGradients[0]}
                start={{ x: 0.5, y: 1 }}
                end={{ x: 0.5, y: 0 }}
                style={styles.tileCover}
              />
            )}
          </View>
          <Text style={[styles.tileTitle, styles.tileText]} numberOfLines={1}>{t.title}</Text>
          <Text style={styles.recentArtist} numberOfLines={1}>{t.artist}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function PlaylistRow({ items }: { items: MyPlaylist[] }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.tileRowScroll}
      contentContainerStyle={styles.tileRow}
    >
      {items.map((p, i) => (
        <Pressable key={p.id} style={styles.tile} onPress={() => Linking.openURL(p.url)}>
          <View style={styles.tileShadow}>
            {p.imageUrl ? (
              <Image source={{ uri: p.imageUrl }} style={styles.tileCover} />
            ) : (
              <LinearGradient
                colors={tileGradients[i % tileGradients.length]}
                start={{ x: 0.5, y: 1 }}
                end={{ x: 0.5, y: 0 }}
                style={styles.tileCover}
              />
            )}
          </View>
          <Text style={[styles.tileTitle, styles.tileText]} numberOfLines={1}>
            {p.name}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export default function ProfileScreen() {
  const { signOut } = useClerk();
  const { getToken } = useAuth();

  //tells the backend which Clerk user owns this Spotify acc
  const linkClerk = async (spotifyToken: string) => {
    try {
      const clerkToken = await getToken();
      if (!clerkToken) return;
      const res = await fetch(`${getApiUrl()}/api/clerk`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${clerkToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ spotifyToken }),
      });
      if (!res.ok) console.warn('Clerk link failed:', res.status, await res.text());
    } catch (e) {
      console.warn('Clerk link error:', e);
    }
  };

  const [menuVisible, setMenuVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<RecentTrack[]>([]);
  const [recentError, setRecentError] = useState<string | null>(null);
  const [myPlaylists, setMyPlaylists] = useState<MyPlaylist[]>([]);
  const [playlistError, setPlaylistError] = useState<string | null>(null);  
  const [spotifyUser, setSpotifyUser] = useState<{
    displayName: string;
    username: string;
    accessToken: string;
    avatarUrl: string | null;
  } | null>(null);

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: SPOTIFY_CLIENT_ID,
      scopes: [
        'user-read-private',
        'user-read-email',
        'playlist-modify-public',
        'playlist-modify-private',
        'user-read-recently-played',
        'playlist-read-private',
      ],
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
      redirectUri,
    },
    discovery
  );

    // Restore the connection when the screen opens
    useEffect(() => {
      (async () => {
        const token = await getValidToken();
        if (!token) return;
        await fetchSpotifyProfile(token, true);
        await loadRecent();
      })();
    }, []);
  
    // Catch the response after Spotify redirects back
    useEffect(() => {
      if (response?.type === 'success' && response.params.code && request?.codeVerifier) {
        exchangeCodeForToken(response.params.code, request.codeVerifier);
      }
    }, [response, request]);
  
    const exchangeCodeForToken = async (code: string, codeVerifier: string) => {
      setLoading(true);
      try {
        const tokenResult = await AuthSession.exchangeCodeAsync(
          {
            clientId: SPOTIFY_CLIENT_ID,
            code,
            redirectUri,
            extraParams: { code_verifier: codeVerifier },
          },
          discovery
        );
  
        if (!tokenResult.accessToken) {
          throw new Error('Spotify did not return an access token.');
        }
  
        await saveTokens(tokenResult);
        await fetchSpotifyProfile(tokenResult.accessToken);
        await loadRecent();
      } catch (err: any) {
        console.error('Spotify token exchange error:', err);
        Alert.alert('Authentication Error', err.message || 'Failed to connect Spotify.');
      } finally {
        setLoading(false);
      }
    };
  
    const fetchSpotifyProfile = async (token: string, silent = false) => {
      setLoading(true);
      try {
        const res = await fetch('https://api.spotify.com/v1/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`Spotify error ${res.status}`);
        const data = await res.json();
        console.log('SPOTIFY /me:', JSON.stringify(data));
  
        setSpotifyUser({
          displayName: data.display_name || 'Spotify User',
          username: `@${data.id}`,
          accessToken: token,
          avatarUrl: data.images?.[0]?.url ?? null,
        });

        //link the Spotify account to the Clerk user in the backend
        linkClerk(token);
  
        if (!silent) Alert.alert('Connected!', `Logged in as ${data.display_name}`);
      } catch (err) {
        console.error(err);
        if (!silent) Alert.alert('Error', 'Failed to fetch Spotify profile details.');
      } finally {
        setLoading(false);
      }
    };

  //load recent tracks 
  const loadRecent = async () => {
    try {
      setRecent(await getRecentlyPlayed(20));
      setRecentError(null);
    } catch (e: any) {
      setRecentError(
        e.message?.toLowerCase().includes('scope')
          ? 'Reconnect Spotify from the ⋯ menu to allow recently played.'
          : e.message
      );
    }
  };

  const loadPlaylists = async (myId: string) => {
    try {
      setMyPlaylists(await getMyPlaylists(myId));
      setPlaylistError(null);
    } catch (e: any) {
      setPlaylistError(
        e.message?.toLowerCase().includes('scope')
          ? 'Reconnect Spotify from the ⋯ menu to show your playlists.'
          : e.message
      );
    }
  };
  
  // Refresh when the tab comes into view (e.g. after making a playlist)
  useFocusEffect(
    useCallback(() => {
      if (spotifyUser) loadPlaylists(spotifyUser.username.slice(1)); // username is "@id"
    }, [spotifyUser?.username])
  );

  const handleConnectSpotify = async () => {
    setMenuVisible(false);
    if (!request) {
      Alert.alert('Error', 'Authentication request is preparing. Try again in a second.');
      return;
    }
    // let WebBrowser default to system handler
    await promptAsync();
  };

  const handleDisconnect = async () => {
    setMenuVisible(false);
    await clearTokens();
    setSpotifyUser(null);
    setRecent([]);
    setMyPlaylists([]);
    Alert.alert('Disconnected', 'Spotify account unlinked.');
  };


  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      bounces={false}
      overScrollMode="never"
    >
      <Header />

      {/* Profile Row */}
      <View style={styles.profileRow}>
      {spotifyUser?.avatarUrl ? (
        <Image source={{ uri: spotifyUser.avatarUrl }} style={styles.avatar} />
      ) : (
        <ProfilePic
          initials={spotifyUser ? spotifyUser.displayName.slice(0, 2).toUpperCase() : 'YN'}
          colorIndex={spotifyUser ? 2 : 3}
          size={71}
        />
      )}
        <View style={styles.profileText}>
          <Text style={styles.name} numberOfLines={1}>
            {spotifyUser ? spotifyUser.displayName : 'You'}
          </Text>
          <Text style={styles.username}>
            {spotifyUser ? spotifyUser.username : '@your_username'}
          </Text>
        </View>

        {/* Triple Dot Menu Button */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={({ pressed }) => [styles.menuButton, pressed && { opacity: 0.6 }]}
          onPress={() => setMenuVisible(true)}
        >
          <Ionicons name="ellipsis-horizontal" size={20} color="#4491E9" />
        </Pressable>
      </View>

      {/* Playlists */}
      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>Playlists</Text>
      {!spotifyUser ? (
        <Text style={styles.recentNote}>Connect Spotify from the ⋯ menu to see your playlists.</Text>
      ) : playlistError ? (
        <Text style={styles.recentNote}>{playlistError}</Text>
      ) : myPlaylists.length === 0 ? (
        <Text style={styles.recentNote}>No playlists on your Spotify account yet.</Text>
      ) : (
        <PlaylistRow items={myPlaylists.map(playlist => ({ ...playlist, createdAt: Date.now() }))} />
      )}
      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>Recently Played</Text>
      {!spotifyUser ? (
        <Text style={styles.recentNote}>Connect Spotify from the ⋯ menu to see what you've been playing.</Text>
      ) : recentError ? (
        <Text style={styles.recentNote}>{recentError}</Text>
      ) : recent.length === 0 ? (
        <Text style={styles.recentNote}>Nothing played recently.</Text>
      ) : (
        <RecentRow tracks={recent} />
      )}

      {/* Triple Dot Action Modal */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setMenuVisible(false)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Settings</Text>

            {spotifyUser ? (
              <Pressable style={styles.disconnectButton} onPress={handleDisconnect}>
                <Ionicons name="close-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.spotifyButtonText}>Disconnect Spotify</Text>
              </Pressable>
            ) : (
              <Pressable
                style={styles.spotifyButton}
                onPress={handleConnectSpotify}
                disabled={!request || loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="musical-notes" size={20} color="#FFFFFF" />
                    <Text style={styles.spotifyButtonText}>Connect to Spotify</Text>
                  </>
                )}
              </Pressable>
            )}

            <Pressable
              style={styles.logOutButton}
              onPress={() => {
                Alert.alert(
                  'Log Out',
                  'Are you sure you want to log out?',
                  [{
                    text: 'Cancel',
                    style: 'cancel',
                  },
                  {
                    text: 'Log Out',
                    style: 'destructive',
                    onPress: async () => {
                      setMenuVisible(false);
                      await signOut();
                      router.replace('/');
                    },
                  },
                  ],
                );
              }}
            >
              <Text style={styles.logOutButtonText}>Log Out</Text>
            </Pressable>

            <Pressable style={styles.cancelButton} onPress={() => setMenuVisible(false)}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    backgroundColor: '#F8F8FF',
  },
  container: {
    paddingBottom: 145,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 26,
    marginTop: 33,
    marginBottom: 33,
    paddingLeft: 34,
  },
  profileText: {
    flex: 1,
    marginTop: -2,
  },
  name: {
    fontFamily: 'IntelOneMono',
    fontSize: 30,
    lineHeight: 44,
    color: '#4491E9',
  },
  username: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 15,
    color: '#4491E9',
  },
  avatar: {
    width: 71,
    height: 71,
    borderRadius: 36,
    backgroundColor: '#C9E2FF',
  },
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
  tileRowScroll: {
    flexGrow: 0,
    marginTop: 18,
  },
  tileRow: {
    gap: 17,
    paddingHorizontal: 32,
  },
  tile: {
    width: 110,
    height: 160,
    alignItems: 'center',
  },
  recentTile: {
    width: 110,
    height: 160,
    alignItems: 'center',
  },
  tileShadow: {
    width: 110,
    height: 110,
    backgroundColor: '#FFFFFF',
  },
  tileCover: {
    width: 110,
    height: 110,
  },
  tileTitle: {
    marginTop: 12,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 15,
    color: '#1A1A1A',
  },
  tileText: { width: 110, textAlign: 'center' },
    recentArtist: {
      width: 110,
      textAlign: 'center',
      marginTop: 2,
      fontFamily: 'Inter_400Regular',
      fontSize: 11,
      lineHeight: 14,
      color: '#4491E9',
    },
    recentNote: {
      marginLeft: 32,
      marginTop: 12,
      marginBottom: 8,
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      color: '#4491E9',
    },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 12,
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: 'IntelOneMono',
    fontSize: 18,
    color: '#4491E9',
    marginBottom: 6,
  },
  spotifyButton: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#1DB954',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  disconnectButton: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#E53E3E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  spotifyButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    fontWeight: '600',
  },
  logOutButton: {
    width: '100%',
    height: 44,
    borderRadius: 14,
    backgroundColor: '#c81919',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logOutButtonText: {
    color: '#ffffff',
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  cancelButton: {
    width: '100%',
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F0F2FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#666666',
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  stars: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
  },
});