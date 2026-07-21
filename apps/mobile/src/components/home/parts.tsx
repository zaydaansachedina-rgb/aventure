/**
 * Home — shared presentational parts in the Nature × Warm theme.
 * Permanent (not the throwaway lab). Used by both Home states + the chat bar.
 */
import { Feather } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { nw } from '@/theme/natureWarm';

/**
 * EmberGlow — soft warm radial halo. RN has no radial-gradient, so this is the
 * native translation: stacked translucent ember circles fading outward.
 */
export function EmberGlow({
  size = 320,
  style,
  intensity = 1,
}: {
  size?: number;
  style?: ViewStyle;
  intensity?: number;
}) {
  // Tuned down for the light Golden Hour canvas — a faint warm halo, not a smudge.
  const rings = [
    { s: size, o: 0.03 * intensity },
    { s: size * 0.7, o: 0.045 * intensity },
    { s: size * 0.45, o: 0.07 * intensity },
    { s: size * 0.24, o: 0.1 * intensity },
  ];
  return (
    <View pointerEvents="none" style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
      {rings.map((r, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            width: r.s,
            height: r.s,
            borderRadius: r.s / 2,
            backgroundColor: nw.color.ember,
            opacity: r.o,
          }}
        />
      ))}
    </View>
  );
}

/**
 * PulseNode — the signature "NOW" node on the timeline. A solid ember dot with a
 * ring that expands and fades on a loop. Web→RN: CSS @keyframes pulse → RN core
 * Animated.loop (no Reanimated/worklets dependency), driven on the native thread.
 */
export function PulseNode({ size = 16 }: { size?: number }) {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(t, {
        toValue: 1,
        duration: 1900,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [t]);

  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 2.6] });
  const opacity = t.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: nw.color.ember,
          transform: [{ scale }],
          opacity,
        }}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: nw.color.ember,
          borderWidth: 3,
          borderColor: nw.color.base,
        }}
      />
    </View>
  );
}

/** Avatar cluster — initials discs, overlapping, with an optional "+N" chip. */
export function Avatars({
  items,
  more,
  size = 34,
  ring = nw.color.surface,
}: {
  items: string[];
  more?: string;
  size?: number;
  ring?: string;
}) {
  // Overlap is kept gentle (28%) so a disc never covers the next disc's initials,
  // and each disc centers a single-line, non-clipped label (fixes two-letter
  // initials reading as cut off in Explore clusters).
  const overlap = -size * 0.28;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {items.map((a, i) => (
        <View
          key={i}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: nw.color.surfaceAlt,
            borderWidth: 2,
            borderColor: ring,
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: i === 0 ? 0 : overlap,
          }}>
          <Text
            numberOfLines={1}
            style={{
              color: nw.color.cream,
              fontFamily: nw.font.bodyBold,
              fontSize: size * 0.3,
              lineHeight: size,
              textAlign: 'center',
              includeFontPadding: false,
            }}>
            {a}
          </Text>
        </View>
      ))}
      {more && (
        <View
          style={{
            height: size,
            minWidth: size,
            paddingHorizontal: 8,
            borderRadius: size / 2,
            backgroundColor: nw.color.surfaceAlt,
            borderWidth: 2,
            borderColor: ring,
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: overlap,
          }}>
          <Text
            numberOfLines={1}
            style={{
              color: nw.color.creamDim,
              fontFamily: nw.font.bodyBold,
              fontSize: size * 0.3,
              includeFontPadding: false,
            }}>
            {more}
          </Text>
        </View>
      )}
    </View>
  );
}

/** Shared greeting header — big serif hello + a state-specific subline. */
export function Greeting({ hello, sub }: { hello: string; sub: string }) {
  return (
    <View>
      <Text style={styles.hello}>{hello}</Text>
      <Text style={styles.sub}>{sub}</Text>
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

/**
 * ChatBar — Home-only. Full-width input field + circular send button. Tapping
 * focuses the field and raises it with the keyboard (the Home screen wraps this in
 * a KeyboardAvoidingView). Sending clears the field; there's no AI backend yet.
 * Rendered as a normal flex child at the bottom of the Home column so it sits
 * directly above the bottom tab bar without overlapping it.
 */
export function ChatBar() {
  const [draft, setDraft] = useState('');
  const canSend = draft.trim().length > 0;

  const send = () => {
    if (!canSend) return;
    // No AI backend yet: clear the field so the send reads as responsive.
    setDraft('');
    Keyboard.dismiss();
  };

  return (
    <View style={styles.chatWrap}>
      <View style={styles.chatField}>
        <TextInput
          style={styles.chatInput}
          placeholder="Ask Aventure anything..."
          placeholderTextColor={nw.color.sage}
          value={draft}
          onChangeText={setDraft}
          returnKeyType="send"
          onSubmitEditing={send}
          blurOnSubmit
        />
        <Pressable
          style={[styles.send, !canSend && styles.sendOff]}
          onPress={send}
          disabled={!canSend}
          hitSlop={6}>
          <Feather name="arrow-up" size={18} color={nw.color.emberInk} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hello: { fontFamily: nw.font.serif, fontSize: 26, lineHeight: 32, color: nw.color.cream },
  sub: { fontFamily: nw.font.body, fontSize: 14, color: nw.color.sage, marginTop: 6 },

  sectionLabel: {
    fontFamily: nw.font.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: nw.color.sage,
    marginTop: 28,
    marginBottom: 12,
  },

  chatWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: nw.color.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: nw.color.line,
  },
  chatField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderRadius: nw.radius.pill,
    paddingLeft: 18,
    paddingRight: 6,
    height: 52,
  },
  chatInput: {
    flex: 1,
    fontFamily: nw.font.body,
    fontSize: 14.5,
    color: nw.color.cream,
    paddingVertical: 0,
  },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: nw.color.ember,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOff: { opacity: 0.4 },
});
