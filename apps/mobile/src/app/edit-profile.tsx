/**
 * Edit profile — editable name, age, city over a warm avatar placeholder, with a
 * Save that writes to the settings store so the edits persist across re-entry
 * (sections 6 + 7). Local draft state; Save commits and returns.
 */
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppHeader, InputField, PrimaryButton, Screen, Txt } from '@/components/ui';
import { lightPalette } from '@/constants/theme';
import { useSettings } from '@/data/settings';

export default function EditProfile() {
  const router = useRouter();
  const { profile, setProfile } = useSettings();
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age);
  const [city, setCity] = useState(profile.city);

  const initial = (name.trim()[0] ?? 'Z').toUpperCase();

  const save = () => {
    setProfile({ name: name.trim() || profile.name, age: age.trim(), city: city.trim() });
    router.back();
  };

  return (
    <Screen>
      <AppHeader wordmark={false} title="Edit profile" back />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Screen scroll contentStyle={{ padding: 20, paddingBottom: 40 }}>
          {/* avatar placeholder */}
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Txt variant="display" color={lightPalette.textPrimary} style={{ fontSize: 34 }}>{initial}</Txt>
            </View>
            <Txt variant="caption" color={lightPalette.textMuted} style={{ marginTop: 10 }}>
              Photo upload coming soon
            </Txt>
          </View>

          <Field label="Name">
            <InputField value={name} onChangeText={setName} placeholder="Your name" returnKeyType="next" />
          </Field>
          <Field label="Age">
            <InputField value={age} onChangeText={setAge} placeholder="Age" keyboardType="number-pad" maxLength={3} />
          </Field>
          <Field label="City">
            <InputField value={city} onChangeText={setCity} placeholder="City" returnKeyType="done" />
          </Field>

          <PrimaryButton label="Save" icon="check" onPress={save} style={{ marginTop: 28 }} />
        </Screen>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 20 }}>
      <Txt variant="label" color={lightPalette.textMuted} style={{ marginBottom: 8 }}>{label}</Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  avatarWrap: { alignItems: 'center', marginTop: 6 },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: lightPalette.surface,
    borderWidth: 1.5,
    borderColor: 'rgba(232,85,127,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
