import { Tabs } from 'expo-router';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

//pages that need to show no nav bar (signed-out pages)
const  HIDDEN = ['sign-up', 'index'];

function CustomNavBar({ state, descriptors, navigation }: any) {
  const router = useRouter();

  if (HIDDEN.includes(state.routes[state.index].name)) {
    return null;
  }

  return (
    <View style={styles.tabBarContainer}>
      <View style={styles.tabBar}>

        {/* Home */}
        <Pressable
          style={({ pressed }) => [
            styles.tab,
            { opacity: pressed ? 0.5 : 1 },
          ]}
          onPress={() => router.push('/home')}
        >
          <Ionicons
            name="home-outline"
            size={40}
            color="#9267DC"
          />
        </Pressable>

        {/* Camera */}
        <Pressable
          style={({ pressed }) => [
            styles.cameraButton,
            { opacity: pressed ? 0.5 : 1 },
          ]}
          onPress={() => router.push('/create-playlist')}
        >
          <Ionicons
            name="camera-outline"
            size={40}
            color="white"
          />
        </Pressable>

        {/* Friends */}
        <Pressable
          style={({ pressed }) => [
            styles.tab,
            { opacity: pressed ? 0.5 : 1 },
          ]}
          onPress={() => router.push('/friends')}
        >
          <Ionicons
            name="people-outline"
            size={40}
            color="#9267DC"
          />
        </Pressable>

      </View>
    </View>
  );
}

export default function AppTabs() {
  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) => <CustomNavBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Log In',
        }}
      />

      <Tabs.Screen
        name="sign-up"
        options={{
          title: 'Sign Up',
        }}
      />

      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
        }}
      />

      <Tabs.Screen
        name="create-playlist"
        options={{
          title: 'Create Playlist',
        }}
      />

      <Tabs.Screen
        name="friends"
        options={{
          title: 'Friends',
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
        }}
      />

      <Tabs.Screen
        name="friend-profile"
        options={{
          title: 'Friend Profile',
        }}
      />

      <Tabs.Screen
        name="spotify-auth"
        options={{
          href: null,   // keeps it out of the tab navigation
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },

  tabBar: {
    width: '100%',
    height: 100,
    backgroundColor: '#E7E6FF',

    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',

    position: 'relative',
  },

  tab: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },

  cameraButton: {
    width: 100,
    height: 100,
    borderRadius: 65,

    backgroundColor: '#9267DC',

    justifyContent: 'center',
    alignItems: 'center',

    position: 'relative',
    top: -30,

    borderWidth: 12,
    borderColor: '#E7E6FF',
  },
});