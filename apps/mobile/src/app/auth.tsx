import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Txt } from '@/components/ui';
import { Fonts, lightPalette, radius, Spacing } from '@/constants/theme';

/**
 * Auth — the slideshow already sold them, so there's no explanation copy here.
 * Just the wordmark and three ways in. We stay inside the Aventure palette
 * (white cards + ink text, brand glyph leading) rather than the platform-default
 * black Apple button, which would break the light-theme rule.
 */

type Provider = {
  glyph: keyof typeof FontAwesome.glyphMap;
  glyphColor: string;
  label: string;
};

function AuthButton({ provider, onPress }: { provider: Provider; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.authBtn, pressed && { opacity: 0.85 }]}>
      <FontAwesome name={provider.glyph} size={20} color={provider.glyphColor} style={styles.glyph} />
      <Txt variant="button" color={lightPalette.textPrimary} style={styles.authLabel}>
        {provider.label}
      </Txt>
    </Pressable>
  );
}

export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const go = () => router.push('/your-details');

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <View style={styles.brand}>
        <View style={styles.mark}>
          <FontAwesome name="compass" size={30} color={lightPalette.onAccent} />
        </View>
        <Txt style={styles.wordmark}>aventure</Txt>
      </View>

      <View style={[styles.actions, { paddingBottom: insets.bottom + Spacing.section }]}>
        <AuthButton
          provider={{ glyph: 'apple', glyphColor: lightPalette.textPrimary, label: 'Continue with Apple' }}
          onPress={go}
        />
        <AuthButton
          provider={{ glyph: 'google', glyphColor: lightPalette.textPrimary, label: 'Continue with Google' }}
          onPress={go}
        />
        <AuthButton
          provider={{ glyph: 'envelope-o', glyphColor: lightPalette.textPrimary, label: 'Continue with email' }}
          onPress={go}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: lightPalette.background },
  brand: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mark: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: lightPalette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  wordmark: { fontFamily: Fonts.display, fontSize: 34, color: lightPalette.textPrimary },
  actions: { paddingHorizontal: Spacing.section },
  authBtn: {
    height: 54,
    borderRadius: radius.button,
    backgroundColor: lightPalette.surface,
    borderWidth: 1,
    borderColor: lightPalette.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  glyph: { position: 'absolute', left: 20 },
  authLabel: { fontFamily: Fonts.bodyMedium },
});
