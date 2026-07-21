/**
 * AI booking / generating. Nature × Warm immersive canvas: a drifting field of
 * ember sparks + a warm glow behind the pulsing crew avatars, with the AI's
 * reasoning lines fading through. No progress bar (per loader spec). On complete
 * it hands off to the reveal.
 *
 * Web→RN: CSS keyframe drift/pulse → RN Animated loops (native driver); radial
 * glow → EmberGlow stacked discs. Stage cadence faked in _questSim.
 */
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { EmberGlow } from '@/components/home/parts';
import { nw } from '@/theme/natureWarm';
import { CREW, useAiBookingSim } from './_questSim';

const { width: DW, height: DH } = Dimensions.get('window');

function rnd(seed: number, n: number) {
  const x = Math.sin(seed * 99.13 + n * 37.7) * 43758.5453;
  return x - Math.floor(x);
}

function DriftDot({ seed }: { seed: number }) {
  const c = useMemo(
    () => ({
      size: 3 + rnd(seed, 1) * 4,
      left: rnd(seed, 2) * DW,
      top: rnd(seed, 3) * DH,
      ax: 24 + rnd(seed, 4) * 56,
      ay: 24 + rnd(seed, 5) * 56,
      dx: 8000 + rnd(seed, 6) * 7000,
      dy: 8000 + rnd(seed, 7) * 7000,
      opacity: 0.12 + rnd(seed, 8) * 0.18,
    }),
    [seed],
  );
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const mk = (val: Animated.Value, dur: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
      );
    const lx = mk(x, c.dx);
    const ly = mk(y, c.dy);
    lx.start();
    ly.start();
    return () => {
      lx.stop();
      ly.stop();
    };
  }, [x, y, c]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: c.left,
        top: c.top,
        width: c.size,
        height: c.size,
        borderRadius: c.size / 2,
        backgroundColor: nw.color.ember,
        opacity: c.opacity,
        transform: [
          { translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-c.ax / 2, c.ax / 2] }) },
          { translateY: y.interpolate({ inputRange: [0, 1], outputRange: [-c.ay / 2, c.ay / 2] }) },
        ],
      }}
    />
  );
}

function DriftField({ count = 24 }: { count?: number }) {
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => i + 1), [count]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {seeds.map((s) => (
        <DriftDot key={s} seed={s} />
      ))}
    </View>
  );
}

function PulseAvatar({ initials, delay }: { initials: string; delay: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 850, delay, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 850, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });
  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });
  const size = 50;
  return (
    <Animated.View
      style={{
        margin: 6,
        opacity,
        transform: [{ scale }],
        borderRadius: (size + 8) / 2,
        backgroundColor: 'rgba(232,150,90,0.14)',
        padding: 3,
      }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: nw.color.surfaceAlt,
          borderWidth: 1,
          borderColor: 'rgba(232,150,90,0.4)',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Text style={{ color: nw.color.cream, fontFamily: nw.font.bodyBold, fontSize: size * 0.34 }}>{initials}</Text>
      </View>
    </Animated.View>
  );
}

export default function AiBooking() {
  const router = useRouter();
  const { snippet } = useAiBookingSim(() => router.replace('/quest-reveal'));

  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }).start();
  }, [snippet, fade]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <DriftField />
      <EmberGlow size={420} intensity={1.3} style={StyleSheet.absoluteFillObject} />

      <View style={styles.body}>
        <View style={styles.avatars}>
          {CREW.map((m, i) => (
            <PulseAvatar key={m.id} initials={m.initials} delay={i * 180} />
          ))}
        </View>

        <Text style={styles.title}>Building your night…</Text>
        <Animated.View style={{ opacity: fade, marginTop: 12, minHeight: 22 }}>
          <Text style={styles.snippet}>{snippet}</Text>
        </Animated.View>

        <Text style={styles.caption}>Usually takes 60–90 seconds</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  avatars: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 280 },
  title: { fontFamily: nw.font.serif, fontSize: 24, color: nw.color.cream, textAlign: 'center', marginTop: 44 },
  snippet: { fontFamily: nw.font.body, fontSize: 14.5, color: nw.color.creamDim, textAlign: 'center' },
  caption: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.sage, textAlign: 'center', marginTop: 36 },
});
