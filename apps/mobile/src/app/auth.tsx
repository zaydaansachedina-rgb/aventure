import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Txt } from '@/components/ui';
import { Fonts, lightPalette, radius, Spacing } from '@/constants/theme';
import type { AuthProviderId } from '@/lib/auth/types';

/**
 * Auth: the slideshow already sold them, so there's no explanation copy here.
 * Just the wordmark and three ways in. We stay inside the Aventure palette
 * (white cards + ink text, brand glyph leading) rather than the platform-default
 * black Apple button, which would break the light-theme rule.
 *
 * Wiring status: email is real (OTP code entry on the next screens). Apple and
 * Google stay stubbed exactly as before (native SDK sign-in is deferred on
 * provider config lead time, not on design); when they land, their
 * signInWithIdToken calls replace the stub navigation inside run() below, and
 * the per-button pending guard already applies to them.
 */

type Provider = {
  id: AuthProviderId;
  glyph: keyof typeof FontAwesome.glyphMap;
  glyphColor: string;
  label: string;
};

const PROVIDERS: Provider[] = [
  { id: 'apple', glyph: 'apple', glyphColor: lightPalette.textPrimary, label: 'Continue with Apple' },
  { id: 'google', glyph: 'google', glyphColor: lightPalette.textPrimary, label: 'Continue with Google' },
  { id: 'email', glyph: 'envelope-o', glyphColor: lightPalette.textPrimary, label: 'Continue with email' },
];

function AuthButton({ provider, pending, onPress }: { provider: Provider; pending: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={pending}
      style={({ pressed }) => [styles.authBtn, (pressed || pending) && { opacity: 0.85 }]}>
      {pending ? (
        <ActivityIndicator color={lightPalette.textPrimary} style={styles.glyph} />
      ) : (
        <FontAwesome name={provider.glyph} size={20} color={provider.glyphColor} style={styles.glyph} />
      )}
      <Txt variant="button" color={lightPalette.textPrimary} style={styles.authLabel}>
        {provider.label}
      </Txt>
    </Pressable>
  );
}

export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Per-button pending, keyed by provider: each button is disabled (with a
  // spinner) for the duration of its own request, and a second tap while
  // pending is a no-op, not a second concurrent call. A bare Pressable has no
  // such guard. The ref is the source of truth for the no-op check (state
  // lags a frame; a fast double-tap would slip past a state-only check), the
  // state drives the spinner.
  const [pending, setPending] = useState<Record<AuthProviderId, boolean>>({
    apple: false,
    google: false,
    phone: false,
    email: false,
  });
  const pendingRef = useRef(pending);

  const run = useCallback(async (provider: AuthProviderId, action: () => void | Promise<void>) => {
    if (pendingRef.current[provider]) return;
    pendingRef.current = { ...pendingRef.current, [provider]: true };
    setPending((p) => ({ ...p, [provider]: true }));
    try {
      await action();
    } finally {
      pendingRef.current = { ...pendingRef.current, [provider]: false };
      setPending((p) => ({ ...p, [provider]: false }));
    }
  }, []);

  const onPress = (provider: AuthProviderId) => () => {
    if (provider === 'email') {
      return run('email', () => router.push('/auth-email'));
    }
    // Apple / Google: still the pre-auth stub (navigates to /your-details,
    // which the route guard bounces back to /auth while signed out). Native
    // SDK flows slot in here later: resolve the native credential, then
    // supabase.auth.signInWithIdToken({ provider, token, nonce }), with the
    // raw nonce passed to Supabase and its hash to the native request.
    return run(provider, () => router.push('/your-details'));
  };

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
        {PROVIDERS.map((p) => (
          <AuthButton key={p.id} provider={p} pending={pending[p.id]} onPress={onPress(p.id)} />
        ))}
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
