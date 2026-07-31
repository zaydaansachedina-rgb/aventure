import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Txt } from '@/components/ui';
import { Fonts, lightPalette, radius, Spacing } from '@/constants/theme';
import { sendEmailOtp } from '@/lib/auth/email';
import { mapAuthError } from '@/lib/auth/errors';
import { logAuthFailure } from '@/lib/auth/log';
import type { AuthFailure } from '@/lib/auth/types';

/**
 * Email entry for OTP sign-in. Sends a 6-digit code, then hands off to
 * /auth-otp for verification. Failures render one inline state per
 * AuthFailure kind (mapped from error.code, never message text); the
 * Continue button doubles as the retry affordance for network failures.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<AuthFailure | null>(null);

  const valid = EMAIL_RE.test(email.trim());

  const submit = async () => {
    // Guard: a second tap while a send is in flight is a no-op, not a second
    // concurrent OTP send (which would burn the resend rate limit).
    if (pending || !valid) return;
    setPending(true);
    setFailure(null);
    try {
      await sendEmailOtp(email.trim());
      router.push({ pathname: '/auth-otp', params: { email: email.trim() } });
    } catch (e) {
      const f = mapAuthError(e);
      logAuthFailure('email', f.code);
      setFailure(f);
    } finally {
      setPending(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Feather name="chevron-left" size={26} color={lightPalette.textPrimary} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}>
          <Txt style={styles.title}>What's your email?</Txt>
          <Txt variant="body" color={lightPalette.textMuted} style={styles.subtitle}>
            We'll send you a 6-digit code. No password to remember.
          </Txt>

          <View style={styles.field}>
            <Txt variant="label" color={lightPalette.textMuted}>
              Email
            </Txt>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="alex@example.com"
              placeholderTextColor={lightPalette.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="done"
              onSubmitEditing={submit}
              style={styles.input}
            />
          </View>

          {failure && (
            <View style={styles.errorBox}>
              <Txt variant="body" color={lightPalette.danger}>
                {failure.message}
              </Txt>
            </View>
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.section }]}>
          <Button
            label={pending ? 'Sending code...' : 'Continue'}
            onPress={valid && !pending ? submit : undefined}
            style={!valid || pending ? { opacity: 0.45 } : undefined}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: lightPalette.background },
  topBar: {
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  scroll: { paddingHorizontal: Spacing.section, paddingTop: Spacing.four },
  title: { fontFamily: Fonts.displayBold, fontSize: 30, lineHeight: 37, color: lightPalette.textPrimary },
  subtitle: { marginTop: 10, marginBottom: Spacing.five },
  field: { marginBottom: Spacing.section },
  input: {
    marginTop: 8,
    height: 54,
    borderRadius: radius.input,
    backgroundColor: lightPalette.surface,
    borderWidth: 1,
    borderColor: lightPalette.border,
    paddingHorizontal: 16,
    fontFamily: Fonts.body,
    fontSize: 17,
    color: lightPalette.textPrimary,
  },
  errorBox: { marginTop: 4 },
  footer: { paddingHorizontal: Spacing.section },
});
