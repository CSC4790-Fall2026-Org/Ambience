//COMPONENT: header with optional back button, logo, and clickable profile picture

import { Pressable, StyleSheet, Text, View, Image } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type HeaderProps = {
  //shows a back button to the left of the logo when needed (used for friends profile page)
  onBack?: () => void;
};

//HOW TO USE: this is a shared top header. put it as the first thing inside a page's ScrollView
//so that it scrolls away with the page
export function Header({ onBack }: HeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    //sizes from figma CSS -- header is 145px (62px status bar area + 83px of content)
    <View style={[styles.header, { paddingTop: insets.top, height: insets.top + 83 }]}>
      <View style={styles.left}>
        {onBack && (
          <Pressable
            onPress={onBack}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" size={22} color="#4491E9" />
          </Pressable>
        )}
        <Image source={require("../../assets/images/AmbienceLogoHorizontal.png")}
          style={{ width: 230, height: 400, resizeMode: "contain", marginLeft: -20 }}
        />
      </View>

      {/* Takes you to your own profile from every page */}
      <Pressable
        onPress={() => router.push('/profile')}
        accessibilityRole="button"
        accessibilityLabel="Your profile"
        style={({ pressed }) => pressed && styles.pressed}
      >
        {/* sizes + colors are estimates from Figma, wasn't able to get the exact values */}
        <LinearGradient
          colors={['#7B6BE8', '#B7A3F2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileButton}
        >
          <Ionicons name="person-outline" size={28} color="rgba(255, 255, 255, 0.8)" />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
    backgroundColor: '#E7E6FF',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  //copied style from the add friend button on the friends page
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#C9E2FF',
  },
  profileButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});