import { useState, useRef, type ComponentRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  Image,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { router } from 'expo-router';
import { useSignUp } from '@clerk/expo';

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

export default function SignUp() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const { signUp } = useSignUp();
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  //had to reference the specific TextInput component type to avoid an error 
  const codeInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const handleRegister = async () => {
    setErrorMessage('');

    // Check that passwords match
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    // Check minimum password length
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }

    const { error } = await signUp.password({
      emailAddress: email,
      password,
      firstName,
      lastName,
    });

    if (error) {
      console.log('Sign-up failed:', JSON.stringify(error, null, 2));

      const code =
        'errors' in error && Array.isArray(error.errors)
          ? error.errors[0]?.code
          : undefined;

      if (code === 'too_many_requests') {
        setErrorMessage('Too many attempts. Please try again later.');
      } else if (
        [
          'form_password_pwned',
          'form_password_compromised',
          'form_password_not_strong_enough',
          'form_password_no_lowercase',
          'form_password_no_uppercase',
          'form_password_no_number',
          'form_password_no_special_char',
          'form_password_matches_identifier',
        ].includes(code ?? '')
      ) {
        setErrorMessage('Please choose a stronger password.');
      } else if (code === 'form_password_length_too_short') {
        setErrorMessage('Password must be at least 8 characters.');
      } else {
        setErrorMessage('Something went wrong. Please try again.');
      }

      return;
    }

    const { error: sendError } =
      await signUp.verifications.sendEmailCode();

    if (sendError) {
      console.log(
        'Verification email failed:',
        JSON.stringify(sendError, null, 2)
      );

      const code =
        'errors' in sendError && Array.isArray(sendError.errors)
          ? sendError.errors[0]?.code
          : undefined;

      if (
        code === 'too_many_requests' ||
        code === 'verification_code_rate_limit_exceeded' ||
        code === 'verification_code_too_many_requests'
      ) {
        setErrorMessage('Too many attempts. Please try again later.');
      } else {
        setErrorMessage('Unable to send verification email. Please try again.');
      }

      return;
    }

    setIsVerifying(true);
  };

  const handleVerify = async () => {
    const { error } = await signUp.verifications.verifyEmailCode({
      code: verificationCode,
    });

    console.log('Sign-up status:', signUp.status);
    console.log('Missing fields:', signUp.missingFields);
    console.log('Unverified fields:', signUp.unverifiedFields);

    if (error) {
      console.log('Verification failed:', JSON.stringify(error, null, 2));
      return;
    }

    const { error: finalizeError } = await signUp.finalize();

    if (finalizeError) {
      console.log('Sign-up finalization failed:', JSON.stringify(finalizeError, null, 2));
      return;
    }

    router.replace('/home');
  };

  if (isVerifying) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Verify Email</Text>

        <View style={styles.form}>
          <Text style={styles.verificationMessage}>
            Enter the 6-digit code we sent to your email.
          </Text>

          <View style={styles.verificationCodeContainer}>
            <Pressable
              style={styles.codeBoxes}
              onPress={() => codeInputRef.current?.focus()}
            >
              {Array.from({ length: 6 }, (_, index) => (
                <View
                  key={index}
                  style={[
                    styles.codeBox,
                    verificationCode.length === index && styles.activeCodeBox,
                  ]}
                >
                  <Text style={styles.codeDigit}>
                    {verificationCode[index] || ''}
                  </Text>
                </View>
              ))}
            </Pressable>

            <TextInput
              ref={codeInputRef}
              style={styles.hiddenCodeInput}
              value={verificationCode}
              onChangeText={(value) =>
                setVerificationCode(value.replace(/\D/g, '').slice(0, 6))
              }
              keyboardType="number-pad"
              maxLength={6}
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
            />
          </View>
          <Pressable style={styles.button} onPress={handleVerify}>
            <Text style={styles.buttonText}>Verify</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Image source={require("../../assets/images/AmbienceLogoVertical.png")}
        style={styles.logo}
      />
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
          onChangeText={(value) => {
            setPassword(value);
            setErrorMessage('');
          }}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />
        {errorMessage ? (
          <Text style={styles.errorText}>{errorMessage}</Text>
        ) : null}
        <Field
          label="Confirm Password"
          value={confirmPassword}
          onChangeText={(value) => {
            setConfirmPassword(value);
            setErrorMessage('');
          }}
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

          <Pressable onPress={() => router.navigate('/')} hitSlop={10} style={styles.loginLink}>
            <Text style={styles.loginLinkText}>Already have an account?</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#F8F8FF',
    alignItems: 'center',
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
    fontSize: 18,
    color: '#9267DC',
  },
  input: {
    width: '100%',
    height: 50,
    paddingHorizontal: 15,
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    color: '#6E43B5',
    backgroundColor: '#F0EDFF',
    borderWidth: 1.5,
    borderColor: '#9860FF',
    borderRadius: 13,
  },

  button: {
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#9463DC',
    borderRadius: 12,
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
    fontSize: 14,
    textDecorationLine: 'underline',
    color: '#9267DC',
  },
  verificationMessage: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#9267DC',
    textAlign: 'center',
  },

  verificationCodeContainer: {
    position: 'relative',
    width: '100%',
  },

  codeBoxes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },

  codeBox: {
    flex: 1,
    height: 52,
    borderWidth: 1.5,
    borderColor: '#9860FF',
    borderRadius: 10,
    backgroundColor: '#F0EDFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  activeCodeBox: {
    borderColor: '#9267DC',
    borderWidth: 2,
  },

  codeDigit: {
    fontFamily: 'Inter_400Regular',
    fontSize: 22,
    color: '#6E43B5',
  },

  hiddenCodeInput: {
    position: 'absolute',
    width: '100%',
    height: 52,
    opacity: 0.01,
  },
  errorText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#9267DC',
    marginTop: -12,
  },
  logo: {
    width: 140,
    height: 140,
    resizeMode: "contain",
  },
});