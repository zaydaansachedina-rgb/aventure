import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, Text, View } from 'react-native';
import { Fonts, lightPalette } from '@/constants/theme';

/**
 * Splash — first frame on cold start. New choreography (no scale/fade):
 *   1. "A" mark centered, white on near-black (#0A0A0A).
 *   2. A falls to the bottom while shrinking (300ms ease-in, scale 1→0.3).
 *   3. Pause at the bottom (100ms).
 *   4. A circular reveal expands upward from bottom-center (550ms ease-out) —
 *      the native equivalent of clip-path circle(0%→220% at 50% 100%).
 *   5. The A fades out over the first 200ms of the expansion.
 *   6. On complete, replace into the welcome slideshow (no back-swipe to splash).
 *
 * Web spec called for Framer Motion + CSS clip-path; this is the RN-native
 * build of the same effect (Animated + a scaling circle), no web deps.
 */
const { width: W, height: H } = Dimensions.get('window');
// Big enough that, scaled to 1 from bottom-center, the circle covers the screen.
const DIAM = 2 * Math.hypot(W, H);
// Deep indigo so the reveal reads against black and hands off to welcome panel 1.
const REVEAL = '#1E1B4B';

export default function Splash() {
  const router = useRouter();
  const fallY = useRef(new Animated.Value(0)).current;
  const fallScale = useRef(new Animated.Value(1)).current;
  const circle = useRef(new Animated.Value(0)).current;
  const aOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fallY, {
          toValue: H * 0.42,
          duration: 300,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(fallScale, {
          toValue: 0.3,
          duration: 300,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(100),
      Animated.parallel([
        Animated.timing(circle, {
          toValue: 1,
          duration: 550,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(aOpacity, {
          toValue: 0,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => router.replace('/welcome-panel-1'));
  }, [fallY, fallScale, circle, aOpacity, router]);

  return (
    <View style={{ flex: 1, backgroundColor: lightPalette.background }}>
      <StatusBar style="dark" />

      {/* Circular reveal — anchored bottom-center, scales 0→1. */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: W / 2 - DIAM / 2,
          top: H - DIAM / 2,
          width: DIAM,
          height: DIAM,
          borderRadius: DIAM / 2,
          backgroundColor: REVEAL,
          transform: [{ scale: circle }],
        }}
      />

      {/* "A" mark — centered, falls + shrinks, then fades. */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={{
            opacity: aOpacity,
            transform: [{ translateY: fallY }, { scale: fallScale }],
          }}>
          {/* No Aventure mark exists in the repo yet — placeholder is a bold
              white "A" in Satoshi Black (not Fraunces — wrong brand feel).
              TODO: swap for the real A mark (SVG/PNG) when it lands. */}
          <Text
            style={{
              fontFamily: Fonts.bodyBlack,
              fontSize: 120,
              lineHeight: 132,
              color: '#FFFFFF',
            }}>
            A
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}
