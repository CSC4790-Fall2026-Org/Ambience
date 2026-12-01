import React, { useEffect, useRef, useState } from 'react';
import Svg, { Path } from 'react-native-svg';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Header } from '../components/header';
import { VibeTuner } from '../components/vibe-tuner';
import { getApiUrl } from '@/lib/api';
import { createPlaylistFromSongs } from '@/lib/spotify';
import { File } from 'expo-file-system';

import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Linking } from 'react-native';

type Song = {
  title: string;
  artist: string;
};

type VibeResult = {
  vibe: string;
  mood: string;
  energy: string;
  season: string;
  timeOfDay: string;
  aesthetic: string;
  songs: Song[];
};

const SUGGESTED_VIBES = [
  'Rainy train ride',
  'Midnight drive',
  'Golden hour',
  'Sunday morning',
  'Summer nostalgia',
];

function CameraIcon() {
  return (
    <Svg width={40} height={40} viewBox="0 0 43 39" fill="none">
      <Path
        d="M37.5417 28.3333C37.5417 29.1069 37.2344 29.8487 36.6874 30.3957C36.1405 30.9427 35.3986 31.25 34.625 31.25H8.37504C7.60149 31.25 6.85963 30.9427 6.31265 30.3957C5.76566 29.8487 5.45837 29.1069 5.45837 28.3333V12.2917C5.45837 11.5181 5.76566 10.7763 6.31265 10.2293C6.85963 9.68229 7.60149 9.375 8.37504 9.375H14.2084L17.125 5H25.875L28.7917 9.375H34.625C35.3986 9.375 36.1405 9.68229 36.6874 10.2293C37.2344 10.7763 37.5417 11.5181 37.5417 12.2917V28.3333Z"
        stroke="white"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M21.5 25.4167C24.7217 25.4167 27.3334 22.805 27.3334 19.5833C27.3334 16.3617 24.7217 13.75 21.5 13.75C18.2784 13.75 15.6667 16.3617 15.6667 19.5833C15.6667 22.805 18.2784 25.4167 21.5 25.4167Z"
        stroke="white"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

//for the glow effect on the result card
const pulse = (v: Animated.Value) => {
  v.stopAnimation();
  v.setValue(0);
  Animated.sequence([
    Animated.timing(v, { toValue: 1, duration: 350, easing: Easing.out(Easing.quad), useNativeDriver: false }),
    Animated.timing(v, { toValue: 0.3, duration: 300, useNativeDriver: false }),
    Animated.timing(v, { toValue: 1, duration: 350, useNativeDriver: false }),
    Animated.timing(v, { toValue: 0, duration: 800, useNativeDriver: false }),
  ]).start();
};

//for the glow effect on the input box
const fadePulse = (v: Animated.Value) => {
  v.stopAnimation();
  v.setValue(0);
  Animated.sequence([
    Animated.timing(v, { toValue: 1, duration: 300, easing: Easing.out(Easing.quad), useNativeDriver: false }),
    Animated.timing(v, { toValue: 0, duration: 1000, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
  ]).start();
};

export default function HomeScreen() {
  const router = useRouter();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [vibe, setVibe] = useState<VibeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);;
  const contentY = useRef(0);
  const resultY = useRef(0);
  const resultGlow = useRef(new Animated.Value(0)).current;
  const inputGlow = useRef(new Animated.Value(0)).current;

  const params = useLocalSearchParams<{ vibe?: string; t?: string }>();

    useEffect(() => {
      if (params.vibe) {
        setDescription(params.vibe);
        setVibe(null);
        setSavedUrl(null);
        fadePulse(inputGlow);
      }
    }, [params.vibe, params.t]);

    useEffect(() => {
      if (!vibe || loading) return;

      const timer = setTimeout(() => {
        scrollRef.current?.scrollTo({
          y: Math.max(0, contentY.current + resultY.current - 125),
          animated: true,
        });
        pulse(resultGlow);
      }, 300);
    
      return () => clearTimeout(timer);
    }, [vibe, loading]);

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Camera Permission',
          'Please allow camera access to take a photo.',
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.length) return;

      setImageUri(result.assets[0].uri);
      setVibe(null);
    } catch (error) {
      console.error(error);
      Alert.alert('Camera Error', 'Something went wrong while taking the photo.');
    }
  };

  const removePhoto = () => {
    setImageUri(null);
  };
  
  const analyzePhoto = async (adjust?: Record<string, string>) => {
    Keyboard.dismiss();
    const text = description.trim();
    const previous = adjust ? vibe : null; // the result being remixed
  
    if (!imageUri && !text && !previous) {
      Alert.alert('Add a photo or describe the vibe', 'Take a photo or type a vibe first.');
      return;
    }
  
    setLoading(true);
    setVibe(null);
    setSavedUrl(null);
  
    try {
      const formData = new FormData();
      if (imageUri) formData.append('image', new File(imageUri) as any);
      if (text) formData.append('description', text);
  
      if (previous && adjust) {
        formData.append(
          'previous',
          JSON.stringify({
            vibe: previous.vibe,
            mood: previous.mood,
            energy: previous.energy,
            season: previous.season,
            timeOfDay: previous.timeOfDay,
            aesthetic: previous.aesthetic,
            songs: previous.songs,
          })
        );
        formData.append('adjust', JSON.stringify(adjust));
      }

      const response = await fetch(`${getApiUrl()}/api/analyze`, {
        method: 'POST',
        body: formData,
      });
  
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to generate playlist.');
  
      setVibe(data);
    } catch (error: any) {
      console.error('Analysis error:', error);
      if (previous) setVibe(previous); // a failed remix shouldn't lose your playlist
      Alert.alert(
        'Generation Failed',
        `${error.message}\n\nMake sure the backend is running and your phone is on the same Wi-Fi as your computer.`,
      );
    } finally {
      setLoading(false);
    }
  };


  const saveToSpotify = async () => {
    if (!vibe) return;
    setSaving(true);
    try {
      const result = await createPlaylistFromSongs(
        vibe.vibe.slice(0, 60) || 'Ambience playlist',
        `${vibe.mood} · ${vibe.aesthetic} · made with Ambience`,
        vibe.songs,
      );
      setSavedUrl(result.url);
      Alert.alert(
        'Playlist created!',
        `Added ${result.added} songs${result.missed ? ` (${result.missed} not found on Spotify)` : ''}.`,
      );
    } catch (error: any) {
      Alert.alert('Could not save to Spotify', error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        automaticallyAdjustKeyboardInsets
      >
        <Header />

        <View
          style={styles.content}
          onLayout={(e) => {
            contentY.current = e.nativeEvent.layout.y;
          }}
        >
          <Text style={styles.title}>Create A Playlist</Text>
          <Text style={styles.subtitle}>
            Give us a feeling. We’ll find the songs.
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={takePhoto}
            disabled={loading}
            style={({ pressed }) => [
              styles.photoCard,
              pressed && styles.pressed,
            ]}
          >
            <LinearGradient
              colors={['#E3E9FF', '#F1E3FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.photoGradient}
            >
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.thumbnail} />
              ) : (
                <View style={styles.cameraCircle}>
                  <CameraIcon />
                </View>
              )}
              <View style={styles.photoTextWrap}>
                <Text style={styles.photoTitle}>
                  {imageUri ? 'Photo selected' : 'Snap a photo'}
                </Text>
                <Text style={styles.photoSubtitle}>
                  {imageUri ? 'Tap to retake your photo' : 'We’ll detect the mood'}
                </Text>
              </View>
              <Text style={styles.cardChevron}>›</Text>
            </LinearGradient>
            {imageUri && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove photo"
              onPress={removePhoto}
              disabled={loading}
              hitSlop={10}
              style={styles.removeButton}
            >
              <Text style={styles.removeText}>✕</Text>
            </Pressable>
          )}
          </Pressable>

          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>or</Text>
            <View style={styles.orLine} />
          </View>

          <Animated.View
            style={[
              styles.inputGlowWrap,
              {
                shadowOpacity: inputGlow.interpolate({ inputRange: [0, 1], outputRange: [0, 0.85] }),
                shadowRadius: inputGlow.interpolate({ inputRange: [0, 1], outputRange: [0, 10] }),
              },
            ]}
          >
            <LinearGradient
              colors={['#E5EDFF', '#F0E4FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.inputGradient}
            >
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Describe the vibe..."
                placeholderTextColor="#9467D7"
                multiline
                maxLength={500}
                returnKeyType="done"
                submitBehavior="blurAndSubmit"
                textAlignVertical="center"
                style={styles.vibeInput}
                accessibilityLabel="Describe the vibe"
              />
            </LinearGradient>
            <Animated.View pointerEvents="none" style={[styles.inputGlowRing, { opacity: inputGlow }]} />
          </Animated.View>

          <Pressable
            accessibilityRole="button"
            onPress={() => analyzePhoto()}
            disabled={loading}
            style={({ pressed }) => [
              styles.generateButton,
              pressed && styles.pressed,
              loading && styles.disabledButton,
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.generateText}>Generate my playlist</Text>
                <Text style={styles.generateArrow}>➜</Text>
              </>
            )}
          </Pressable>

          <Text style={styles.suggestedHeading}>Suggested vibes</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestedList}
          >
            {SUGGESTED_VIBES.map((item) => (
              <Pressable
                key={item}
                accessibilityRole="button"
                onPress={() => {
                  setDescription(item);
                  fadePulse(inputGlow);
                }}
                style={({ pressed }) => [
                  styles.suggestion,
                  pressed && styles.pressed,
                ]}
              >
                <LinearGradient
                  colors={['#E1E9FF', '#F1E2FF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.suggestionGradient}
                >
                  <View style={styles.suggestionDot} />
                  <Text style={styles.suggestionText}>{item}</Text>
                </LinearGradient>
              </Pressable>
            ))}
          </ScrollView>

          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#9564DE" />
              <Text style={styles.loadingText}>Finding your vibe...</Text>
            </View>
          )}

          {vibe && !loading && (
            <Animated.View
            style={[
              styles.resultContainer,
              {
                shadowColor: '#9267DC',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: resultGlow.interpolate({ inputRange: [0, 1], outputRange: [0, 0.9] }),
                shadowRadius: resultGlow.interpolate({ inputRange: [0, 1], outputRange: [0, 18] }),
              },
            ]}
            onLayout={(e) => {
              resultY.current = e.nativeEvent.layout.y;
            }}
          >
              <Text style={styles.resultEyebrow}>YOUR VIBE</Text>
              <Text style={styles.resultTitle}>{vibe.vibe}</Text>
              <View style={styles.detailGrid}>
                {[
                  ['Mood', vibe.mood],
                  ['Energy', vibe.energy],
                  ['Season', vibe.season],
                  ['Time', vibe.timeOfDay],
                  ['Aesthetic', vibe.aesthetic],
                ].map(([label, value]) => (
                  <View key={label} style={styles.detailPill}>
                    <Text style={styles.detailLabel}>{label}</Text>
                    <Text style={styles.detailValue}>{value}</Text>
                  </View>
                ))}
              </View>
                <VibeTuner
                result={vibe || undefined}
                loading={loading as boolean}
                onApply={(adjust: Record<string, string>) => analyzePhoto(adjust)}
                />
              <View style={styles.songsSection}>
                <Text style={styles.songsTitle}>Songs for your vibe</Text>
                <Text style={styles.songsSubtitle}>
                  Songs we think fit this moment
                </Text>
                {vibe.songs?.map((song, index) => (
                  <View
                    key={`${song.title}-${song.artist}-${index}`}
                    style={styles.songRow}
                  >
                    <Text style={styles.songNumber}>{index + 1}</Text>
                    <View style={styles.songInfo}>
                      <Text style={styles.songTitle}>{song.title}</Text>
                      <Text style={styles.songArtist}>{song.artist}</Text>
                    </View>
                  </View>
                ))}
                <Pressable
                  accessibilityRole="button"
                  onPress={savedUrl ? () => Linking.openURL(savedUrl) : saveToSpotify}
                  disabled={saving}
                  style={({ pressed }) => [
                    styles.spotifyButton,
                    pressed && styles.pressed,
                    saving && styles.disabledButton,
                  ]}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.spotifyButtonText}>
                      {savedUrl ? 'Open in Spotify' : 'Add to Spotify playlist'}
                    </Text>
                  )}
                </Pressable>
              </View>
              <Animated.View pointerEvents="none" style={[styles.glowRingCard, { opacity: resultGlow }]} />
            </Animated.View>
          )}
        </View>
      </ScrollView>

    </View>
    
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
  scrollContent: {
    paddingBottom: 130,
  },
  header: {
    height: 134,
    paddingHorizontal: 36,
    paddingTop: 42,
    backgroundColor: '#E9E7FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    color: '#9267DC',
    fontSize: 36,
    fontWeight: '400',
  },
  profileButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#9A72F0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#B8A3FF',
  },
  profileIcon: {
    color: '#F5F1FF',
    fontSize: 28,
    lineHeight: 34,
  },
  content: {
    paddingHorizontal: 27,
    paddingTop: 17,
  },
  title: {
    marginTop: 7,
    fontFamily: 'Intel One Mono',
    fontStyle: 'normal',
    fontSize: 27,
    lineHeight: 36,
    color: '#4491E9',
    letterSpacing: 1.1,
  },
  subtitle: {
    color: '#9267DC',
    fontSize:  15,
    marginTop: 3,
    marginLeft: 3,
    marginBottom: 31,
  },
  photoCard: {
    height: 98,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: '#6477FF',
    shadowColor: '#7B72C9',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  photoGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  cameraCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#B69AFB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8065D0',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 2,
  },
  cameraIcon: {
    color: '#FFFFFF',
    fontSize: 39,
    fontWeight: '700',
  },
  removeButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(146, 103, 220, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 16,
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  photoTextWrap: {
    flex: 1,
    marginLeft: 13,
  },
  photoTitle: {
    fontFamily: 'Intel One Mono',
    fontStyle: 'normal',
    color: '#9267DC',
    fontSize: 20,
    marginBottom: 5,
  },
  photoSubtitle: {
    color: '#A789E4',
    fontSize: 14,
    marginLeft: 1,
   
  },
  cardChevron: {
    color: '#9267DC',
    fontSize: 32,
    paddingHorizontal: 5,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 22,
    gap: 10,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#C9D9FF',
  },
  orText: {
    color: '#4491E9',
    fontSize: 18,
  },
  inputGlowWrap: {
    borderRadius: 9,
    backgroundColor: '#F8F8FF',
    shadowColor: '#9267DC',
    shadowOffset: { width: 0, height: 0 },
  },
  inputGlowRing: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#6477FF',
  },
  inputGradient: {
    fontFamily: 'Intel One Mono',
    height: 150,
    borderRadius: 9,
    borderWidth: 1.2,
    borderColor: '#6477FF',
    overflow: 'hidden',
    shadowColor: '#7B72C9',
    shadowOpacity: 0.16,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  vibeInput: {
    fontFamily: 'Intel One Mono',
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 16,
    paddingBottom: 12,
    color: '#5F55A9',
    fontSize: 16,
    textAlignVertical: 'top',
  },
  generateButton: {
    minHeight: 39,
    alignSelf: 'flex-end',
    marginTop: 16,
    marginBottom: 27,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: '#A98AF1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    shadowColor: '#8065D0',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  generateText: {
    fontFamily: 'Intel One Mono',
    fontStyle: 'normal',
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
  },
  generateArrow: {
    fontFamily: 'Intel One Mono',
    fontStyle: 'normal',
    color: '#FFFFFF',
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.65,
  },
  suggestedHeading: {
    fontFamily: 'Intel One Mono',
    fontStyle: 'normal',
    color: '#4491E9',
    fontSize: 15,
    marginLeft: 8,
    marginBottom: 17,
    letterSpacing: 0.4,
  },
  suggestedList: {
    paddingHorizontal: 5,
    paddingBottom: 12,
    gap: 12,
  },
  suggestion: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#6877FF',
    shadowColor: '#7469B8',
    shadowOpacity: 0.16,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  suggestionGradient: {
    height: 45,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  suggestionDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#B9A1F6',
    borderWidth: 1,
    borderColor: '#D0C2FF',
  },
  suggestionText: {
    fontFamily: 'IntelOneMono',
    color: '#9278C7',
    fontSize: 14,
    paddingRight: 4,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 9,
  },
  loadingText: {
    color: '#9267DC',
    fontSize: 14,
  },
  glowRingCard: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#9267DC',
  },
  resultContainer: {
    marginTop: 22,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  resultEyebrow: {
    fontFamily: 'Intel One Mono',
    color: '#9267DC',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },
  resultTitle: {
    fontFamily: 'Intel One Mono',
    color: '#5F55A9',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 6,
    marginBottom: 14,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  detailPill: {
    backgroundColor: '#F2EEFF',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    minWidth: '30%',
    flexGrow: 1,
  },
    detailLabel: {
    fontFamily: 'Intel One Mono',
    color: '#A084E8',
    fontSize: 13,
    fontWeight: '700',
  },
  detailValue: {
    fontFamily: 'Intel One Mono',
    color: '#000000',
    fontSize: 13,
    marginTop: 3,
  },
  descriptionSection: {
    marginTop: 15,
  },
  descriptionText: {
    fontFamily: 'Intel One Mono',
    color: '#514A66',
    fontSize: 15,
    lineHeight: 20,
    marginTop: 4,
  },
  songsSection: {
    marginTop: 20,
    paddingTop: 17,
    borderTopWidth: 1,
    borderTopColor: '#EEE8FF',
  },
  songsTitle: {
    fontFamily: 'Intel One Mono',
    color: '#9267DC',
    fontSize: 17,
    fontWeight: '800',
  },
  songsSubtitle: {
    fontFamily: 'Intel One Mono',
    color: '#81788F',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 8,
  },
  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECF8',
  },
  songNumber: {
    width: 28,
    color: '#9267DC',
    fontSize: 13,
    fontWeight: '700',
  },
  songInfo: {
    flex: 1,
  },
  songTitle: {
    fontFamily: 'Intel One Mono',
    color: '#342E44',
    fontSize: 14,
    fontWeight: '700',
  },
  songArtist: {
    fontFamily: 'Intel One Mono',
    color: '#81788F',
    fontSize: 12,
    marginTop: 2,
  },
  bottomNav: {
    height: 92,
    backgroundColor: '#E9E7FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 22,
    borderTopWidth: 1,
    borderTopColor: '#E1DCFF',
  },
  navItem: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIcon: {
    color: '#9267DC',
    fontSize: 47,
    lineHeight: 54,
  },
  activeCamera: {
    width: 98,
    height: 98,
    borderRadius: 49,
    backgroundColor: '#9564DE',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -28,
    borderWidth: 7,
    borderColor: '#E9E7FF',
  },
  activeCameraIcon: {
    color: '#FFFFFF',
    fontSize: 43,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
  spotifyButton: {
    height: 46,
    marginTop: 18,
    borderRadius: 12,
    backgroundColor: '#1DB954',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotifyButtonText: {
    fontFamily: 'Intel One Mono',
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
