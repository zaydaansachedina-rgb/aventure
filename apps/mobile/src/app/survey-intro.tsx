import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Txt } from '@/components/ui';
import { Fonts, lightPalette, Spacing } from '@/constants/theme';

/**
 * Survey intro — sets expectations and can't be skipped (no skip / back affordance).
 * Shares the survey's warm Golden Hour language: linen base, Fraunces prompt,
 * terracotta accents. Hands off to the one-question-per-screen flow.
 */

const POINTS: { icon: keyof typeof Feather.glyphMap; title: string; body: string }[] = [
  {
    icon: 'help-circle',
    title: '10 quick questions',
    body: 'One at a time. There are no wrong answers.',
  },
  {
    icon: 'clock',
    title: 'About two minutes',
    body: 'Tap an answer and it moves you straight on.',
  },
  {
    icon: 'compass',
    title: 'Shapes every quest',
    body: 'We tune the budget, pace and venues to your vibe.',
  },
];

export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(rise, {
        toValue: 0,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, rise]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <Animated.View
        style={[styles.body, { opacity: fade, transform: [{ translateY: rise }] }]}>
        <Txt variant="label" color={lightPalette.textMuted} style={styles.kicker}>
          Personality survey
        </Txt>
        <Txt style={styles.title}>Let’s find your vibe</Txt>
        <Txt variant="body" color={lightPalette.textMuted} style={styles.subtitle}>
          A few questions so your quests actually fit you. Everyone does it once,
          it’s how the crew’s nights come out right.
        </Txt>

        <View style={styles.points}>
          {POINTS.map((p) => (
            <View key={p.title} style={styles.pointRow}>
              <View style={styles.pointIcon}>
                <Feather name={p.icon} size={18} color={lightPalette.textMuted} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="crew" color={lightPalette.textPrimary}>
                  {p.title}
                </Txt>
                <Txt variant="secondary" color={lightPalette.textMuted} style={{ marginTop: 2 }}>
                  {p.body}
                </Txt>
              </View>
            </View>
          ))}
        </View>
      </Animated.View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.section }]}>
        <Button label="Start" onPress={() => router.push('/survey-question')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: lightPalette.background },
  body: { flex: 1, paddingHorizontal: Spacing.section, justifyContent: 'center' },
  kicker: { marginBottom: 12 },
  title: { fontFamily: Fonts.displayBold, fontSize: 32, lineHeight: 39, color: lightPalette.textPrimary },
  subtitle: { marginTop: 12, maxWidth: 330 },
  points: { marginTop: Spacing.five },
  pointRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: Spacing.section },
  pointIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: lightPalette.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  footer: { paddingHorizontal: Spacing.section },
});
