//default gemini layout, change later with figma
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';

type Song = {
  title: string;
  artist: string;
};

type VibeResult = {
  vibe: string;
  setting: string;
  mood: string;
  atmosphere: string;
  energy: string;
  season: string;
  timeOfDay: string;
  aesthetic: string;
  songs: Song[];
};

export default function HomeScreen() { // Create a playlist page, later on just change this to open to sign in/sign up page
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [vibe, setVibe] = useState<VibeResult | null>(null);
  const [loading, setLoading] = useState(false);

  const takePhoto = async () => {
    try {
      // Ask the user for camera permission
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Camera Permission',
          'Please allow camera access to take a photo.'
        );
        return;
      }

      // Open the phone camera
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      // User cancelled the camera
      if (result.canceled || !result.assets?.length) {
        return;
      }

      const photo = result.assets[0];

      // Show the photo in the app
      setImageUri(photo.uri);

      // Clear any previous vibe
      setVibe(null);

      // Send photo to Gemini
      await analyzePhoto(photo.uri);
    } catch (error) {
      console.error(error);

      Alert.alert(
        'Camera Error',
        'Something went wrong while taking the photo.'
      );
    }
  };

  const analyzePhoto = async (uri: string) => {
    setLoading(true);

    try {
      const formData = new FormData();

      const imageResponse = await fetch(uri);
      const imageBlob = await imageResponse.blob();

      formData.append(
        'image',
        imageBlob,
        'vibe-photo.jpg'
      );

      // Send the photo to the Next.js backend
      // Replace the IP below if your computer's IP changes
      const response = await fetch(
        'http://10.4.54.141:3000/api/analyze',
        {
          method: 'POST',
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || 'Failed to analyze image.'
        );
      }

      setVibe(data);
    } catch (error) {
      console.error('Analysis error:', error);

      Alert.alert(
        'Analysis Failed',
        'We could not analyze your photo. Make sure your Next.js backend is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.tempLogo}>Logo</Text>
        </View>
        {/* TITLE */}
        <Text style={styles.title}>Create A Playlist</Text>

        <Text style={styles.subtitle}>
          Give us a feeling. We’ll find the songs.
        </Text>

        {/* PHOTO */}
        <View style={styles.photoContainer}>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.photo}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.cameraEmoji}>📸</Text>

              <Text style={styles.placeholderTitle}>
                Capture a moment
              </Text>

              <Text style={styles.placeholderSubtitle}>
                We'll analyze the vibe
              </Text>
            </View>
          )}
        </View>

        {/* CAMERA BUTTON */}
        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}
          onPress={takePhoto}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? 'ANALYZING...' : 'TAKE A PHOTO'}
          </Text>
        </Pressable>

        {/* LOADING */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" />

            <Text style={styles.loadingText}>
              Finding your vibe...
            </Text>
          </View>
        )}

        {/* GEMINI RESULT */}
        {vibe && !loading && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultTitle}>
              ✨ YOUR VIBE
            </Text>

            <Text style={styles.vibeText}>
              {vibe.vibe}
            </Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                Mood
              </Text>

              <Text style={styles.detailValue}>
                {vibe.mood}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                Energy
              </Text>

              <Text style={styles.detailValue}>
                {vibe.energy}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                Season
              </Text>

              <Text style={styles.detailValue}>
                {vibe.season}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                Time
              </Text>

              <Text style={styles.detailValue}>
                {vibe.timeOfDay}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                Aesthetic
              </Text>

              <Text style={styles.detailValue}>
                {vibe.aesthetic}
              </Text>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>
                Setting
              </Text>

              <Text style={styles.description}>
                {vibe.setting}
              </Text>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>
                Atmosphere
              </Text>

              <Text style={styles.description}>
                {vibe.atmosphere}
              </Text>
            </View>

            {/* SONG RECOMMENDATIONS */}
            <View style={styles.songsSection}>
              <Text style={styles.songsTitle}>
                🎵 SONGS FOR YOUR VIBE
              </Text>

              <Text style={styles.songsSubtitle}>
                Songs Gemini thinks fit this moment
              </Text>

              {vibe.songs?.map((song, index) => (
                <View
                  key={`${song.title}-${song.artist}-${index}`}
                  style={styles.songRow}
                >
                  <View style={styles.songNumberContainer}>
                    <Text style={styles.songNumber}>
                      {index + 1}
                    </Text>
                  </View>

                  <View style={styles.songInfo}>
                    <Text style={styles.songTitle}>
                      {song.title}
                    </Text>

                    <Text style={styles.songArtist}>
                      {song.artist}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
  );
}

/* ------------------------------------------------ */
/* STYLES                                           */
/* ------------------------------------------------ */

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F8F8FF',
    paddingBottom: 40,
  },

  scrollView: {
    backgroundColor: '#F8F8FF',
  },

  content: {
    padding: 24,
    paddingTop: 70,
    paddingBottom: 50,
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

  title: {
    marginLeft: 26,
    marginTop: 20,
    fontFamily: 'Intel One Mono',
    fontStyle: 'normal',
    fontWeight: 400,
    fontSize: 28,
    lineHeight: 44,
    color: '#4491E9',
  },

  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 30,
    color: '#666',
  },

  photoContainer: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#E7E0D8',
  },

  photo: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cameraEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },

  placeholderTitle: {
    fontSize: 20,
    fontWeight: '700',
  },

  placeholderSubtitle: {
    marginTop: 6,
    color: '#777',
  },

  button: {
    marginTop: 22,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonPressed: {
    opacity: 0.7,
  },

  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },

  loadingContainer: {
    alignItems: 'center',
    marginTop: 28,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: '#666',
  },

  resultContainer: {
    marginTop: 30,
    padding: 22,
    borderRadius: 24,
    backgroundColor: '#FFF',
  },

  resultTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },

  vibeText: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 20,
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },

  detailLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#555',
  },

  detailValue: {
    flex: 1,
    textAlign: 'right',
    marginLeft: 20,
    fontSize: 14,
    color: '#333',
  },

  detailSection: {
    marginTop: 18,
  },

  description: {
    marginTop: 6,
    lineHeight: 21,
    color: '#444',
  },

  /* SONGS */

  songsSection: {
    marginTop: 28,
    paddingTop: 22,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },

  songsTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },

  songsSubtitle: {
    marginTop: 6,
    marginBottom: 14,
    fontSize: 14,
    color: '#777',
  },

  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },

  songNumberContainer: {
    width: 34,
    alignItems: 'center',
  },

  songNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: '#999',
  },

  songInfo: {
    flex: 1,
    marginLeft: 8,
  },

  songTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222',
  },

  songArtist: {
    marginTop: 3,
    fontSize: 14,
    color: '#777',
  },
});