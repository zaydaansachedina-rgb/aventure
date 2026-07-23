/**
 * Quest Reveal — the emotional centrepiece, DUSK MODE (docs/build-tasks.md
 * Task 6). The whole crew lands here at once and the quest name *erupts*.
 * Drama comes from choreography over the deep-plum dusk canvas: an accent bloom
 * swells behind the title, the name springs up with a heavy + success haptic,
 * an accent underline draws out, then the plan staggers in and the CTA settles
 * last.
 *
 * Approved layout exception: the itinerary is a single connected vertical
 * thread — numbered waypoint nodes linked by a continuous line (Now = accent,
 * upcoming stops = surfaceRaised tones), not stacked rows.
 *
 * Web→RN: CSS @keyframes → native-driver Animated (spring for the erupt, timing +
 * stagger for settle); radial bloom → stacked accent discs scaled by build ×
 * breathing × a bloom "kick"; haptics via expo-haptics (lazy-required, no-ops if
 * absent). "Everyone sees it at once" is server-authoritative — we animate on mount.
 * // TODO: trigger from server Realtime broadcast.
 */
import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Screen } from '@/components/ui';
import { Fonts, duskPalette } from '@/constants/theme';

/* --------------------------------------------------------------- haptics */
type HapticsModule = {
  impactAsync?: (style?: unknown) => Promise<void> | void;
  notificationAsync?: (type?: unknown) => Promise<void> | void;
  ImpactFeedbackStyle?: { Light: unknown; Medium: unknown; Heavy: unknown };
  NotificationFeedbackType?: { Success: unknown };
};
let Haptics: HapticsModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Haptics = require('expo-haptics') as HapticsModule;
} catch {
  Haptics = null;
}
function hImpact(style: 'Light' | 'Medium' | 'Heavy') {
  try {
    void Haptics?.impactAsync?.(Haptics?.ImpactFeedbackStyle?.[style]);
  } catch {
    /* no-op */
  }
}
function hSuccess() {
  try {
    void Haptics?.notificationAsync?.(Haptics?.NotificationFeedbackType?.Success);
  } catch {
    /* no-op */
  }
}

const STOPS = [
  { n: 'Cocktails at The Cloak Bar', t: '8:00 PM' },
  { n: 'Dinner at Gusto 101', t: '9:15 PM' },
  { n: 'Late-night arcade at Tilt', t: '11:00 PM' },
];

const BLOOM_AT = 1500; // ms — the moment the name lands

export default function QuestReveal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // build
  const glowOpacity = useRef(new Animated.Value(0)).current;
  const glowScale = useRef(new Animated.Value(0.6)).current;
  const glowPulse = useRef(new Animated.Value(1)).current;
  const glowKick = useRef(new Animated.Value(1)).current; // bloom punch
  const eyebrowOpacity = useRef(new Animated.Value(0)).current;
  const eyebrowY = useRef(new Animated.Value(12)).current;
  // bloom
  const nameOpacity = useRef(new Animated.Value(0)).current;
  const nameScale = useRef(new Animated.Value(0.82)).current;
  const nameY = useRef(new Animated.Value(24)).current;
  const underline = useRef(new Animated.Value(0)).current;
  // settle
  const metaOpacity = useRef(new Animated.Value(0)).current;
  const metaY = useRef(new Animated.Value(14)).current;
  const stopAnims = useRef(STOPS.map(() => new Animated.Value(0))).current;
  const ctaOpacity = useRef(new Animated.Value(0)).current;
  const ctaY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    // build: glow swells, eyebrow rises
    Animated.parallel([
      Animated.timing(glowOpacity, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(glowScale, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(eyebrowOpacity, { toValue: 1, duration: 600, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(eyebrowY, { toValue: 0, duration: 600, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();

    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, { toValue: 1.07, duration: 1700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(glowPulse, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    timers.push(setTimeout(() => breathe.start(), 1100));

    timers.push(setTimeout(() => hImpact('Light'), 60));
    timers.push(setTimeout(() => hImpact('Light'), 900));

    // BLOOM
    timers.push(
      setTimeout(() => {
        hImpact('Heavy');
        hSuccess();
        // background blooms warm — a quick scale kick on the glow
        Animated.sequence([
          Animated.timing(glowKick, { toValue: 1.18, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.spring(glowKick, { toValue: 1.04, friction: 6, tension: 40, useNativeDriver: true }),
        ]).start();
        Animated.parallel([
          Animated.spring(nameScale, { toValue: 1, friction: 7, tension: 55, useNativeDriver: true }),
          Animated.timing(nameOpacity, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.timing(nameY, { toValue: 0, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]).start();
        Animated.timing(underline, { toValue: 1, duration: 600, delay: 280, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
      }, BLOOM_AT),
    );

    // settle: meta, stops, CTA
    timers.push(
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(metaOpacity, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.timing(metaY, { toValue: 0, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]).start();
      }, BLOOM_AT + 320),
    );
    timers.push(
      setTimeout(() => {
        Animated.stagger(
          100,
          stopAnims.map((a) => Animated.timing(a, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true })),
        ).start();
      }, BLOOM_AT + 560),
    );
    timers.push(
      setTimeout(() => {
        hImpact('Light');
        Animated.parallel([
          Animated.timing(ctaOpacity, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.timing(ctaY, { toValue: 0, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]).start();
      }, BLOOM_AT + 560 + STOPS.length * 100 + 240),
    );

    return () => {
      timers.forEach(clearTimeout);
      breathe.stop();
    };
  }, [glowOpacity, glowScale, glowPulse, glowKick, eyebrowOpacity, eyebrowY, nameOpacity, nameScale, nameY, underline, metaOpacity, metaY, stopAnims, ctaOpacity, ctaY]);

  const underlineW = underline.interpolate({ inputRange: [0, 1], outputRange: [0, 84] });
  const glowT = Animated.multiply(Animated.multiply(glowScale, glowPulse), glowKick);

  return (
    <Screen mode="dusk">
      {/* Designated dusk-mode screen (docs/build-tasks.md): every crossing of
          the light/dusk boundary uses this same cross-fade, both directions. */}
      <Stack.Screen options={{ animation: 'fade', contentStyle: { backgroundColor: duskPalette.background } }} />

      {/* accent bloom — stacked discs, scaled by build × breathing × kick */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: glowOpacity, transform: [{ scale: glowT }] }]}>
        <GlowDisc size={480} opacity={0.06} />
        <GlowDisc size={340} opacity={0.09} />
        <GlowDisc size={230} opacity={0.13} />
        <GlowDisc size={140} opacity={0.18} />
      </Animated.View>

      <View style={[styles.body, { paddingTop: insets.top }]}>
        <Animated.View style={{ opacity: eyebrowOpacity, transform: [{ translateY: eyebrowY }] }}>
          <Text style={styles.eyebrow}>YOUR QUEST IS READY</Text>
        </Animated.View>

        <Animated.View style={{ opacity: nameOpacity, transform: [{ scale: nameScale }, { translateY: nameY }], alignItems: 'center' }}>
          <Text style={styles.name}>Speakeasy &amp; Late-Night Eats</Text>
          <Animated.View style={[styles.underline, { width: underlineW }]} />
        </Animated.View>

        <Animated.View style={{ opacity: metaOpacity, transform: [{ translateY: metaY }], alignItems: 'center' }}>
          <Text style={styles.meta}>3 stops · Distillery District · 8:00 PM</Text>
          <Text style={styles.sub}>Everything&apos;s booked and paid. Just show up.</Text>
        </Animated.View>

        {/* Itinerary — one connected thread: numbered waypoint nodes, Now → Next
            → Later. Node 1 (current) is accent; upcoming nodes fade to
            surfaceRaised tones ("hasn't happened yet" vs "happening now"). */}
        <View style={styles.stops}>
          {STOPS.map((s, i) => {
            const isNow = i === 0;
            const stage = i === 0 ? 'Now' : i === 1 ? 'Next' : 'Later';
            return (
              <Animated.View
                key={s.n}
                style={{
                  opacity: stopAnims[i],
                  transform: [{ translateY: stopAnims[i].interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
                }}>
                <View style={styles.stopRow}>
                  <View style={styles.nodeCol}>
                    <View style={[styles.node, isNow ? styles.nodeNow : styles.nodeUpcoming]}>
                      <Text style={[styles.nodeNum, isNow ? styles.nodeNumNow : styles.nodeNumUpcoming]}>{i + 1}</Text>
                    </View>
                    {i < STOPS.length - 1 && <View style={styles.thread} />}
                  </View>
                  <View style={styles.stopBody}>
                    <Text style={styles.stopName}>{s.n}</Text>
                    <Text style={styles.stopMeta}>
                      <Text style={[styles.stage, isNow ? styles.stageNow : styles.stageUpcoming]}>{stage}</Text>
                      {'  ·  '}
                      {s.t}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            );
          })}
        </View>
      </View>

      <Animated.View style={[styles.footer, { paddingBottom: insets.bottom + 24, opacity: ctaOpacity, transform: [{ translateY: ctaY }] }]}>
        <Button mode="dusk" height={54} label="See the plan" icon="arrow-right" onPress={() => router.push('/quest-command')} />
      </Animated.View>
    </Screen>
  );
}

function GlowDisc({ size, opacity }: { size: number; opacity: number }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: '44%',
        left: '50%',
        width: size,
        height: size,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        borderRadius: size / 2,
        backgroundColor: duskPalette.accent,
        opacity,
      }}
    />
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  eyebrow: { fontFamily: Fonts.bodyBold, fontSize: 11.5, letterSpacing: 1.8, color: duskPalette.accent, textAlign: 'center', marginBottom: 18 },
  name: { fontFamily: Fonts.displayBold, fontSize: 42, lineHeight: 48, color: duskPalette.textPrimary, textAlign: 'center' },
  underline: { height: 4, borderRadius: 2, backgroundColor: duskPalette.accent, marginTop: 18 },
  meta: { fontFamily: Fonts.display, fontSize: 15, color: duskPalette.textMuted, textAlign: 'center', marginTop: 22 },
  sub: { fontFamily: Fonts.body, fontSize: 14, color: duskPalette.textMuted, textAlign: 'center', marginTop: 8, maxWidth: 300 },

  stops: { width: '100%', marginTop: 34 },
  stopRow: { flexDirection: 'row', alignItems: 'stretch' },
  nodeCol: { width: 26, alignItems: 'center', marginRight: 14, paddingTop: 2 },
  node: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  nodeNow: { backgroundColor: duskPalette.accent },
  nodeUpcoming: { backgroundColor: duskPalette.surfaceRaised },
  nodeNum: { fontFamily: Fonts.bodyBold, fontSize: 12 },
  nodeNumNow: { color: duskPalette.onAccent },
  nodeNumUpcoming: { color: duskPalette.textMuted },
  thread: { flex: 1, width: 2, backgroundColor: duskPalette.surfaceRaised, marginTop: 2 },
  stopBody: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingBottom: 20 },
  stopName: { flex: 1, fontFamily: Fonts.display, fontSize: 16, color: duskPalette.textPrimary, marginRight: 10 },
  stopMeta: { fontFamily: Fonts.body, fontSize: 13.5, color: duskPalette.textMuted },
  stage: { fontFamily: Fonts.bodyBold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
  stageNow: { color: duskPalette.accent },
  stageUpcoming: { color: duskPalette.textMuted },

  footer: { paddingHorizontal: 24 },
});
