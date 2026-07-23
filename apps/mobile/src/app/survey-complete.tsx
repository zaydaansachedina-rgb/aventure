import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Txt } from '@/components/ui';
import { Fonts, lightPalette, Spacing } from '@/constants/theme';

/**
 * Survey complete — the warm pay-off at the end of the question flow. Sits on the
 * warmest end of the Golden Hour drift the survey ends on, then leads straight
 * into crew formation. router.replace so the survey can't be swiped back into.
 */
export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const pop = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
      Animated.timing(fade, {
        toValue: 1,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [pop, fade]);

  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <View style={styles.body}>
        <Animated.View style={[styles.badge, { opacity: pop, transform: [{ scale }] }]}>
          <Feather name="check" size={48} color="#FFFFFF" />
        </Animated.View>

        <Animated.View style={{ opacity: fade, alignItems: 'center' }}>
          <Txt style={styles.title}>That’s your vibe, locked in</Txt>
          <Txt variant="body" color={lightPalette.textMuted} style={styles.subtitle}>
            We’ll use this to shape every quest. Now for the fun part. Find the
            people you’ll actually go out with.
          </Txt>
        </Animated.View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.section }]}>
        <Button
          label="Find my crew"
          icon="users"
          onPress={() => router.replace('/empty-crew-hub')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FBE6CC' }, // warmest end of the survey drift
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
  },
  badge: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: lightPalette.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.five,
  },
  title: {
    fontFamily: Fonts.displayBold,
    fontSize: 30,
    lineHeight: 37,
    color: lightPalette.textPrimary,
    textAlign: 'center',
  },
  subtitle: { textAlign: 'center', marginTop: 14, maxWidth: 320 },
  footer: { paddingHorizontal: Spacing.section },
});
