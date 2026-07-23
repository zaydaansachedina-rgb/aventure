import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton, Txt } from '@/components/ui';
import { Fonts, lightPalette, Spacing } from '@/constants/theme';

/**
 * Welcome slideshow — a single self-contained pager (NOT four routes). Four
 * full-bleed gradient panels, each a different mood. Auto-advances every 3.5s,
 * swipeable to skip ahead, and CROSSFADES (400ms) rather than slides.
 *
 * RN-native build of a web spec: CSS gradients → expo-linear-gradient,
 * crossfade → Animated opacity, swipe → PanResponder (core, no gesture root).
 */

type Panel = { title: string; body: string; grad: [string, string] };

const PANELS: Panel[] = [
  {
    title: 'Your crew. Your night.',
    body: 'Roll with your people and make tonight actually happen.',
    grad: ['#1E1B4B', '#0A0A0A'], // deep indigo → black
  },
  {
    title: 'No planning. Just show up.',
    body: 'Aventure plans the whole night. You just show up.',
    grad: ['#7C3AED', '#0A0A0A'], // electric purple → black
  },
  {
    title: 'AI finds what fits your whole crew.',
    body: "One night that fits everyone's vibe and budget.",
    grad: ['#B45309', '#0A0A0A'], // warm amber → black
  },
  {
    title: 'The night reveals itself.',
    body: 'Locked in, then revealed to the whole crew at once.',
    grad: ['#0F766E', '#0A0A0A'], // teal → black (teases the reveal)
  },
];

const TOTAL = PANELS.length;
const AUTO_ADVANCE_MS = 3500;

function Dot({ active }: { active: boolean }) {
  const w = useRef(new Animated.Value(active ? 24 : 6)).current;
  useEffect(() => {
    Animated.spring(w, { toValue: active ? 24 : 6, friction: 7, tension: 80, useNativeDriver: false }).start();
  }, [active, w]);
  return (
    <Animated.View
      style={{
        width: w,
        height: 6,
        borderRadius: 3,
        marginHorizontal: 4,
        backgroundColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.35)',
      }}
    />
  );
}

export function WelcomePanel(_props?: { index?: number }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const iRef = useRef(0);
  const animating = useRef(false);
  const opacities = useRef(PANELS.map((_, k) => new Animated.Value(k === 0 ? 1 : 0))).current;

  const goTo = useCallback(
    (next: number) => {
      const cur = iRef.current;
      if (next < 0 || next === cur || animating.current) return;
      if (next >= TOTAL) {
        router.replace('/auth');
        return;
      }
      animating.current = true;
      Animated.parallel([
        Animated.timing(opacities[cur], {
          toValue: 0,
          duration: 400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacities[next], {
          toValue: 1,
          duration: 400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start(() => {
        animating.current = false;
      });
      iRef.current = next;
      setI(next);
    },
    [opacities, router],
  );

  // Auto-advance — resets each time the panel changes.
  useEffect(() => {
    const t = setTimeout(() => goTo(iRef.current + 1), AUTO_ADVANCE_MS);
    return () => clearTimeout(t);
  }, [i, goTo]);

  // Swipe left → next, swipe right → previous.
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderRelease: (_e, g) => {
        if (g.dx <= -40) goTo(iRef.current + 1);
        else if (g.dx >= 40) goTo(iRef.current - 1);
      },
    }),
  ).current;

  const isLast = i === TOTAL - 1;

  return (
    <View style={{ flex: 1, backgroundColor: lightPalette.background }} {...pan.panHandlers}>
      {/* Slideshow panels are still dark cinematic gradients → keep light status glyphs. */}
      <StatusBar style="light" />

      {/* Crossfading gradient panels. */}
      {PANELS.map((p, k) => (
        <Animated.View
          key={k}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: opacities[k] }]}>
          <LinearGradient
            colors={p.grad}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.copy, { paddingTop: insets.top + 120 }]}>
            <Txt style={styles.title}>{p.title}</Txt>
            <Txt style={styles.body}>{p.body}</Txt>
          </View>
        </Animated.View>
      ))}

      {/* Fixed overlay — skip, dots, CTA (do not crossfade). */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        {!isLast && (
          <Pressable onPress={() => router.replace('/auth')} hitSlop={12} style={styles.skip}>
            <Txt variant="button" color="rgba(255,255,255,0.7)">
              Skip
            </Txt>
          </Pressable>
        )}
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.section }]}>
        <View style={styles.dots}>
          {PANELS.map((_, k) => (
            <Dot key={k} active={k === i} />
          ))}
        </View>
        {isLast && <PrimaryButton label="Let's go  →" onPress={() => router.replace('/auth')} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  copy: { flex: 1, paddingHorizontal: Spacing.five, alignItems: 'center' },
  title: {
    fontFamily: Fonts.displayBold,
    fontSize: 34,
    lineHeight: 40,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  body: {
    fontFamily: Fonts.body,
    fontSize: 16,
    lineHeight: 23,
    color: 'rgba(255,255,255,0.78)',
    textAlign: 'center',
    marginTop: 16,
    maxWidth: 320,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.section,
  },
  skip: { paddingVertical: 6, paddingHorizontal: 6 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: Spacing.section },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.section },
});
