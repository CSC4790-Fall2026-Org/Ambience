import { Text, View, TextInput, Pressable, StyleSheet, ScrollView, Platform, Image } from 'react-native';
import { router } from 'expo-router';

import { useSignIn } from '@clerk/expo'
import { useRef, useState, type ComponentRef } from 'react';

export default function LogIn() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { signIn } = useSignIn();
    const [errorMessage, setErrorMessage] = useState('');
    const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

    const handleSignIn = async () => {
      setErrorMessage('');

      const { error } = await signIn.password({
          emailAddress: email,
          password: password,
      });

      if (error) {
        console.log('Sign-in failed:', JSON.stringify(error, null, 2));

        const code =
          'errors' in error && Array.isArray(error.errors)
          ? error.errors[0]?.code
          : undefined;

        if (code === 'too_many_requests') {
          setErrorMessage('Too many attempts. Please try again later.');
        } else if (code === 'form_identifier_not_found') {
          setErrorMessage('Invalid email. Create an account.');
        } else if (code === 'form_password_incorrect') {
          setErrorMessage('Incorrect password.');
        } else {
          setErrorMessage('Something went wrong. Please try again.');
        }

        return;
      } //end if (error)

      if (signIn.status === 'complete') {
          await signIn.finalize();
          router.replace('/home');
      }
    };

    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: '#F8F8FF' }}
        contentContainerStyle={[styles.container, { minHeight: 760 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        automaticallyAdjustKeyboardInsets
      >
        <Image source={require("../../assets/images/AmbienceLogoVertical.png")}
          style={styles.logo}
        />
        <Text style={styles.loginTitle}>Log in</Text>
          <View style={styles.loginForm}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                  style={styles.input}
                  placeholder="Email"
                  placeholderTextColor="#C9ADF5"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    setErrorMessage('');
                  }}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  submitBehavior="submit"
              />
              <Text style={styles.label}>Password</Text>
              <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor="#C9ADF5"
                  secureTextEntry
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    setErrorMessage('');
                  }}
                  returnKeyType="go"
                  onSubmitEditing={handleSignIn}
              />
              {errorMessage ? (
                <Text style={styles.errorText}>{errorMessage}</Text>
              ) : null}
              <Pressable
                  style={styles.signInButton}
                  onPress={handleSignIn}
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
           {__DEV__ && (
            <Pressable
              style={[styles.signupButton, { position: 'absolute', bottom: 32 }]}
              onPress={() => router.replace('/home')}
            >
              <Text style={styles.signUpText}>bypass login</Text>
            </Pressable>
          )}
      </ScrollView>
    )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
    alignItems: 'center',
  },
  loginTitle: {
    position: "absolute",
    width: 186,
    height: 65,
    left: 108,
    top: 220,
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
    top: 290,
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
  errorText: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: '#9267DC',
    marginTop: -12,
  },
  logo: {
    width: 200,
    height: 210,
    resizeMode: "contain",
    paddingTop: 70,
  },
});