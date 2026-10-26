import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { router } from 'expo-router';

//note: one labeled input box (style from figma, label + placeholder read the same)
function Field({
  label,
  containerStyle,
  ...inputProps
}: { label: string; containerStyle?: StyleProp<ViewStyle> } & TextInputProps) {
  return (
    <View style={[styles.field, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      {/* ...inputProps passes along everything Field didn't use itself */}
      <TextInput
        style={styles.input}
        placeholder={label}
        placeholderTextColor="#CAB2F3"
        selectionColor="#9267DC"
        autoCorrect={false}
        {...inputProps}
      />
    </View>
  );
}

export default function SignUpScreen() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // TODO: connect Clerk
  const handleRegister = () => {};

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Sign Up</Text>

      <View style={styles.form}>
        <View style={styles.nameRow}>
          <Field
            label="First Name"
            containerStyle={styles.half}
            value={firstName}
            onChangeText={setFirstName}
            autoCapitalize="words"
            autoComplete="given-name"
          />
          <Field
            label="Last Name"
            containerStyle={styles.half}
            value={lastName}
            onChangeText={setLastName}
            autoCapitalize="words"
            autoComplete="family-name"
          />
        </View>
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />
        <Field
          label="Confirm Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />

        <View>
          <Pressable
            onPress={handleRegister}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Text style={styles.buttonText}>Register</Text>
          </Pressable>

          {/* TODO: point at the log-in page (index.tsx is currently a placeholder) */}
          <Pressable onPress={() => router.navigate('/')} hitSlop={10} style={styles.loginLink}>
            <Text style={styles.loginLinkText}>Already have an account?</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    backgroundColor: '#F8F8FF',
  },
  //centers the title + form (also, scrolls if a small screen needs it)
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 56,
  },

  title: {
    marginBottom: 36,
    textAlign: 'center',
    fontFamily: 'IntelOneMono',
    fontSize: 36,
    lineHeight: 50,
    color: '#9267DC',
  },

  //figma measurements: 320px card, 24px padding, 24px between fields
  form: {
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
    gap: 24,
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 14,
    backgroundColor: '#E7E6FF',
    borderWidth: 1,
    borderColor: '#D9D9D9',
    borderRadius: 8,
  },
  field: {
    gap: 8,
  },
  //first + last name share one row, 12px apart
  nameRow: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  label: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    lineHeight: 22,
    color: '#9267DC',
  },
  input: {
    height: 40,
    paddingHorizontal: 16,
    paddingVertical: 0,
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    color: '#1A1A1A',
    backgroundColor: '#F0EDFF',
    borderWidth: 1,
    borderColor: '#9267DC',
    borderRadius: 8,
  },

  button: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#9267DC',
    borderWidth: 1,
    borderColor: '#9267DC',
    borderRadius: 8,
  },
  pressed: {
    opacity: 0.6,
  },
  buttonText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    color: '#F5F5F5',
  },
  loginLink: {
    alignSelf: 'center',
    marginTop: 9,
  },
  loginLinkText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 15,
    textDecorationLine: 'underline',
    color: '#9267DC',
  },
});