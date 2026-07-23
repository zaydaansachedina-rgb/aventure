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

/**
 * Your details — first name + age, nothing else. No last name, no username
 * (per the onboarding spec). Continue stays inert until both are valid.
 */
export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [firstName, setFirstName] = useState('');
  const [age, setAge] = useState('');

  const ageNum = Number(age);
  const ageValid = age.length > 0 && Number.isInteger(ageNum) && ageNum >= 16 && ageNum <= 99;
  const valid = firstName.trim().length > 0 && ageValid;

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
          <Txt style={styles.title}>A couple of basics</Txt>
          <Txt variant="body" color={lightPalette.textMuted} style={styles.subtitle}>
            Just your first name and age, nothing else.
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
              Age
            </Txt>
            <TextInput
              value={age}
              onChangeText={(t) => setAge(t.replace(/[^0-9]/g, '').slice(0, 2))}
              placeholder="21"
              placeholderTextColor={lightPalette.textMuted}
              keyboardType="number-pad"
              maxLength={2}
              style={styles.input}
            />
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.section }]}>
          <Button
            label="Continue"
            onPress={valid ? () => router.push('/notifications-pre-prompt') : undefined}
            style={!valid ? { opacity: 0.45 } : undefined}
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
  footer: { paddingHorizontal: Spacing.section },
});
