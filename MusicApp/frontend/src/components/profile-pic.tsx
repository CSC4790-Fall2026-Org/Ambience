//COMPONENT: profile picture with gradient background and initials
//used in friends page, user profile page, and friend profile page

import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

//profile pic backgrounds as [bottom, top] -- figma uses angular gradients which React Native can't draw so these are vertical gradients
const profilePicGradients = [
  ['#E7E6FF', '#C8E1FF'] as const,
  ['#F0E6FF', '#C8D2FF'] as const,
  ['#F8E6FF', '#CDC8FF'] as const,
  ['#EFE6FF', '#EAC8FF'] as const,
  ['#FDE6FF', '#C8E1FF'] as const,
  ['#EEE6FF', '#C8E9FF'] as const,
];

type ProfilePicProps = {
  initials: string;
  //picks one of the gradients so that it's random
  colorIndex?: number;
  size?: number;
};

export function ProfilePic({ initials, colorIndex = 0, size = 64 }: ProfilePicProps) {
  const colors = profilePicGradients[colorIndex % profilePicGradients.length];
  const circle = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={[styles.shadow, circle]}>
      <LinearGradient
        colors={colors}
        start={{ x: 0.5, y: 1 }}
        end={{ x: 0.5, y: 0 }}
        style={[styles.circle, circle]}
      >
        {/* 20px initials on the 64px profile pic -- estimates from Figma + scaled for other sizes */}
        <Text style={[styles.initials, { fontSize: size * 0.3125 }]}>{initials}</Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    backgroundColor: '#FFFFFF',
    boxShadow: '0 2px 6px 2px rgba(0, 0, 0, 0.12)',
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: 'Inter_700Bold',
    color: '#1A1A1A',
  },
});