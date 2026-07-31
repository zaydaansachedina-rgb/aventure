import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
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
import { useAuth } from '@/lib/auth/AuthProvider';
import { supabase } from '@/lib/supabase';

/**
 * Your details: first name + date of birth, nothing else. No last name, no
 * username (per the onboarding spec). Continue stays inert until both are
 * valid, and now both persist: a real profiles update through the
 * profiles_update_self RLS policy.
 *
 * The birthdate (not a raw age number) is the server-enforced 16+ gate: the
 * profiles_age_16_plus check constraint rejects an under-16 write at the
 * database. The client check below is the friendly first pass; the
 * constraint violation branch (Postgres 23514) is its own distinct state
 * here, a validation failure, not a network or auth error.
 */

// The app is 16+. Latest acceptable birthdate is exactly 16 years ago today
// (the minimum age is inclusive, same as the DB constraint).
function latestAllowedDob(): Date {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 16);
  return d;
}

function earliestAllowedDob(): Date {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 100);
  return d;
}

// Postgres date columns take 'YYYY-MM-DD'. Built from local components, not
// toISOString(), which would shift the calendar day in non-UTC timezones.
function toPgDate(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// Where the spinner starts when nothing is picked yet: inside the valid
// range, so the common case is a small scroll, not a 20-year one.
function defaultPickerValue(): Date {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 20);
  return d;
}

export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, status, refreshProfile, signOut } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [dob, setDob] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [pending, setPending] = useState(false);
  // The under-16 state is validation, shown separately from submit failures.
  const [underage, setUnderage] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const ageValid = dob !== null && dob.getTime() <= latestAllowedDob().getTime();
  const valid = firstName.trim().length > 0 && ageValid;

  const onPick = (e: DateTimePickerEvent, picked?: Date) => {
    // Android closes on any interaction; iOS keeps the spinner open
    // (live-updates) until the user taps Done.
    if (Platform.OS === 'android') setShowPicker(false);
    if (e.type === 'dismissed' || !picked) return;
    setDob(picked);
    setUnderage(picked.getTime() > latestAllowedDob().getTime());
  };

  const submit = async () => {
    if (pending || !valid || !user) return;
    setPending(true);
    setSubmitError(null);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ first_name: firstName.trim(), date_of_birth: toPgDate(dob) })
        .eq('id', user.id)
        .select('id');

      if (error) {
        console.warn(`[auth] details_submit_failed code=${error.code ?? 'unknown'}`);
        if (error.code === '23514') {
          // profiles_age_16_plus rejected the write: the hard backstop for
          // the same rule the client check enforces softly above.
          setUnderage(true);
        } else {
          setSubmitError('Something went wrong saving your details. Please try again.');
        }
        return;
      }
      if (data.length === 0) {
        // No row updated: the profiles row the signup trigger should have
        // created is missing (or RLS hid it). Not retryable blind.
        console.warn('[auth] details_submit_failed code=no_profile_row');
        setSubmitError('Something went wrong saving your details. Please try again in a moment.');
        return;
      }

      // The route guard reads date_of_birth to mark onboarding complete;
      // refresh before navigating so it doesn't bounce this push back here.
      await refreshProfile();
      router.push('/notifications-pre-prompt');
    } catch {
      console.warn('[auth] details_submit_failed code=network');
      setSubmitError('No connection. Check your network and try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        {status === 'needs_details' ? (
          // The guard forces this screen until a birthdate is written, so a
          // back chevron would just bounce straight back here. The honest
          // way off is signing out (an abandoned-signup account exit).
          <Pressable onPress={signOut} hitSlop={12}>
            <Feather name="log-out" size={22} color={lightPalette.textPrimary} />
          </Pressable>
        ) : (
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Feather name="chevron-left" size={26} color={lightPalette.textPrimary} />
          </Pressable>
        )}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}>
          <Txt style={styles.title}>A couple of basics</Txt>
          <Txt variant="body" color={lightPalette.textMuted} style={styles.subtitle}>
            Just your first name and birthday, nothing else.
          </Txt>

          <View style={styles.field}>
            <Txt variant="label" color={lightPalette.textMuted}>
              First name
            </Txt>
            <TextInput
              value={firstName}
              onChangeText={setFirstName}
              placeholder="Alex"
              placeholderTextColor={lightPalette.textMuted}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="next"
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Txt variant="label" color={lightPalette.textMuted}>
              Date of birth
            </Txt>
            <Pressable onPress={() => setShowPicker((s) => !s)} style={styles.input}>
              <Txt
                variant="body"
                color={dob ? lightPalette.textPrimary : lightPalette.textMuted}
                style={{ fontSize: 17 }}>
                {dob
                  ? dob.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
                  : 'Tap to pick'}
              </Txt>
            </Pressable>
            {underage && (
              <Txt variant="body" color={lightPalette.danger} style={styles.underage}>
                You need to be at least 16 to use aventure.
              </Txt>
            )}
          </View>

          {showPicker && (
            <View>
              <DateTimePicker
                value={dob ?? defaultPickerValue()}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                maximumDate={new Date()}
                minimumDate={earliestAllowedDob()}
                onChange={onPick}
                themeVariant="light"
              />
              {Platform.OS === 'ios' && (
                <Pressable onPress={() => setShowPicker(false)} hitSlop={8} style={styles.pickerDone}>
                  <Txt variant="button" color={lightPalette.textPrimary}>
                    Done
                  </Txt>
                </Pressable>
              )}
            </View>
          )}

          {submitError && (
            <Txt variant="body" color={lightPalette.danger} style={styles.underage}>
              {submitError}
            </Txt>
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.section }]}>
          <Button
            label={pending ? 'Saving...' : 'Continue'}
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
    justifyContent: 'center',
  },
  underage: { marginTop: 10 },
  pickerDone: { alignSelf: 'center', paddingVertical: 10 },
  footer: { paddingHorizontal: Spacing.section },
});
