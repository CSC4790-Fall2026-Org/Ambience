import { Text, View, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { makeRedirectUri } from 'expo-auth-session';

const redirectUri = makeRedirectUri({ scheme: 'musicapp', path: 'spotify-auth' });

export default function LogIn() {
    return (
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
        <Text selectable style={{ position: 'absolute', top: 60, left: 10, right: 10, fontSize: 11, color: 'red' }}>
          {redirectUri}
        </Text>
        <Text style={{ position: 'absolute', top: 80, left: 10, fontSize: 11, color: 'red' }}>
          ID: {process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID?.slice(0, 4)}…{process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID?.slice(-4)}
        </Text>
        <Text style={styles.loginTitle}>Log in</Text>
        <View style={styles.loginForm}>
            <Text style={styles.label}>Email</Text>
            <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#C9ADF5"
                keyboardType="email-address"
                autoCapitalize="none"
            />
            <Text style={styles.label}>Password</Text>
            <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#C9ADF5"
                secureTextEntry
            />
            <Pressable
                style={styles.signInButton}
                onPress={() => {
                    router.push('/home');
                }}
                >
                <Text style={styles.signInText}>Sign In</Text>
            </Pressable>
            <Pressable
                style={styles.signupButton}
                onPress={() => router.push('/sign-up')}
                >
                <Text style={styles.signUpText}>Don't have an account yet?</Text>
            </Pressable>
        </View>
        </ScrollView>
    )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F8F8FF',
    paddingBottom: 40,
  },
  scrollView: {
    backgroundColor: '#F8F8FF',
  },
  loginTitle: {
    position: "absolute",
    width: 186,
    height: 65,
    left: 108,
    top: 180,
    fontFamily: "Intel One Mono",
    fontWeight: "400",
    fontSize: 36,
    lineHeight: 50,
    textAlign: "center",
    color: "#9267DC",
  },

  loginForm: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    padding: 24,
    gap: 24,
    position: "absolute",
    width: 320,
    minWidth: 320,
    height: 390,
    left: 41,
    top: 250,
    backgroundColor: "#E7E6FF",
    borderWidth: 1,
    borderColor: "#D9D9D9",
    borderRadius: 8,
  },

  loginSignup: {
    position: "absolute",
    width: 218,
    height: 22,
    left: 92,
    top: 566,
    fontFamily: "Inter",
    fontWeight: "400",
    fontSize: 12,
    lineHeight: 15,
    textAlign: "center",
    textDecorationLine: "underline",
    color: "#9267DC",
  },
  label: {
    fontFamily: "Inter",
    fontSize: 18,
    color: "#9267DC",
  },
  input: {
    width: "100%",
    height: 50,
    borderWidth: 1.5,
    borderColor: "#9860FF",
    borderRadius: 13,
    paddingHorizontal: 15,
    fontFamily: "Inter",
    fontSize: 16,
    color: "#6E43B5",
    backgroundColor: "#F0EDFF",
  },
  signInButton: {
    width: "100%",
    height: 45,
    backgroundColor: "#9463DC",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  signInText: {
    fontFamily: "Inter",
    fontSize: 16,
    color: "#FFFFFF",
  },
  signupButton: {
  width: "100%",
  alignItems: "center",
  },
  signUpText: {
    fontFamily: "Inter",
    fontSize: 14,
    color: "#9267DC",
    textAlign: "center",
    textDecorationLine: "underline",
  },
});