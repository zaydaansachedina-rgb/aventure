import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { sendEmailOtp, verifyEmailOtp } from '@/lib/auth/email';
import { mapAuthError } from '@/lib/auth/errors';
import { logAuthFailure } from '@/lib/auth/log';
import type { AuthFailure } from '@/lib/auth/types';

/**
 * OTP entry for email sign-in. On success there is deliberately no manual
 * navigation: supabase-js persists the session and fires SIGNED_IN, and
 * AuthProvider's route guard moves the user onward (to /your-details when
 * date_of_birth is still null, else into the app).
 *
 * States (all mapped from error.code):
 *   expired/wrong code  message + instant resend (one GoTrue code covers both)
 *   rate limited        "wait before retrying", not a generic error
 *   network             the Verify button is the retry affordance
 *   banned / unknown    their own copy; unknown is logged, never auto-retried
 */
export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { email } = useLocalSearchParams<{ email: string }>();

  const [code, setCode] = useState('');
  const [verifyPending, setVerifyPending] = useState(false);
  const [resendPending, setResendPending] = useState(false);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [resent, setResent] = useState(false);

  const valid = code.length === 6;

  const verify = async () => {
    if (verifyPending || !valid || !email) return;
    setVerifyPending(true);
    setFailure(null);
    setResent(false);
    try {
      await verifyEmailOtp(email, code);
      // No navigation here: SIGNED_IN drives AuthProvider's route guard.
    } catch (e) {
      const f = mapAuthError(e);
      logAuthFailure('email', f.code);
      setFailure(f);
    } finally {
      setVerifyPending(false);
    }
  };

  const resend = async () => {
    if (resendPending || !email) return;
    setResendPending(true);
    setFailure(null);
    setResent(false);
    try {
      await sendEmailOtp(email);
      setResent(true);
      setCode('');
    } catch (e) {
      const f = mapAuthError(e);
      logAuthFailure('email', f.code);
      setFailure(f);
    } finally {
      setResendPending(false);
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
          <Txt style={styles.title}>Check your email</Txt>
          <Txt variant="body" color={lightPalette.textMuted} style={styles.subtitle}>
            We sent a 6-digit code to {email ?? 'your email'}. Enter it below.
          </Txt>

          <View style={styles.field}>
            <Txt variant="label" color={lightPalette.textMuted}>
              Code
            </Txt>
            <TextInput
              value={code}
              onChangeText={(t) => setCode(t.replace(/[^0-9]/g, '').slice(0, 6))}
              placeholder="123456"
              placeholderTextColor={lightPalette.textMuted}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              returnKeyType="done"
              onSubmitEditing={verify}
              style={[styles.input, styles.codeInput]}
            />
          </View>

          {failure && (
            <View style={styles.errorBox}>
              <Txt variant="body" color={lightPalette.danger}>
                {failure.message}
              </Txt>
            </View>
          )}
          {resent && !failure && (
            <View style={styles.errorBox}>
              <Txt variant="body" color={lightPalette.success}>
                New code sent.
              </Txt>
            </View>
          )}

          <Pressable onPress={resend} disabled={resendPending} hitSlop={8} style={styles.resend}>
            <Txt variant="button" color={lightPalette.textPrimary} style={resendPending ? { opacity: 0.45 } : undefined}>
              {resendPending ? 'Sending...' : 'Resend code'}
            </Txt>
          </Pressable>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.section }]}>
          <Button
            label={verifyPending ? 'Verifying...' : 'Verify'}
            onPress={valid && !verifyPending ? verify : undefined}
            style={!valid || verifyPending ? { opacity: 0.45 } : undefined}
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
  codeInput: { letterSpacing: 8, fontSize: 20 },
  errorBox: { marginTop: 4 },
  resend: { marginTop: Spacing.four, alignSelf: 'center' },
  footer: { paddingHorizontal: Spacing.section },
});
