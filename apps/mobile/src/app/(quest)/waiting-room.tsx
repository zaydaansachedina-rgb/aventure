/**
 * Quest flow — waiting room. DUSK MODE (docs/build-tasks.md Task 6): one of the
 * four high-emotion screens. Crew pays into escrow; avatars fill in as each
 * member pays. When the crew is fully funded, AI booking fires.
 * Accent on this screen is reserved for the countdown numerals and the CTA —
 * avatar status is paid = success, idle = muted/neutral, never accent.
 * Sim logic unchanged (useWaitingRoomSim / useCountdown).
 */
import { Feather } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Screen } from '@/components/ui';
import { Fonts, duskPalette } from '@/constants/theme';
import { CREW, QUEST, questDeadline, useCountdown, useWaitingRoomSim } from './_questSim';

function PayAvatar({ initials, paid, size = 46 }: { initials: string; paid: boolean; size?: number }) {
  const pop = useRef(new Animated.Value(paid ? 1 : 0)).current;
  useEffect(() => {
    if (paid) Animated.spring(pop, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }).start();
  }, [paid, pop]);
  const scale = pop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.18, 1] });
  // paid = success, idle = muted/neutral — accent is NOT used for avatar status here.
  const ringColor = paid ? duskPalette.success : duskPalette.textMuted;
  const fill = paid ? duskPalette.success : duskPalette.background;
  return (
    <Animated.View style={{ backgroundColor: ringColor, borderRadius: (size + 8) / 2, padding: 2, margin: 5, transform: [{ scale }] }}>
      <View style={{ backgroundColor: duskPalette.surfaceRaised, borderRadius: (size + 4) / 2, padding: 2 }}>
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: fill, alignItems: 'center', justifyContent: 'center' }}>
          {paid ? (
            // dark ink on the success fill (8.28:1, per the dusk token table)
            <Feather name="check" size={size * 0.5} color={duskPalette.onAccent} />
          ) : (
            <Text style={{ color: duskPalette.textMuted, fontFamily: Fonts.bodyBold, fontSize: size * 0.34 }}>{initials}</Text>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

export default function WaitingRoom() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { paidIds, payCurrentUser, total, paidCount, allPaid, currentUserPaid } = useWaitingRoomSim();
  const [deadline] = useState(() => questDeadline());
  const { label, expired } = useCountdown(deadline);

  useEffect(() => {
    if (!allPaid) return;
    const t = setTimeout(() => router.replace('/ai-booking'), 900);
    return () => clearTimeout(t);
  }, [allPaid, router]);

  useEffect(() => {
    if (expired && !allPaid) router.replace('/waiting-room-timeout');
  }, [expired, allPaid, router]);

  return (
    <Screen mode="dusk">
      {/* Designated dusk-mode screen (docs/build-tasks.md): every crossing of
          the light/dusk boundary uses this same cross-fade, both directions. */}
      <Stack.Screen options={{ animation: 'fade', contentStyle: { backgroundColor: duskPalette.background } }} />
      {/* header — back chevron + centered title (same layout as the light flow header) */}
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.headerSide}>
          <Feather name="chevron-left" size={24} color={duskPalette.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Waiting room</Text>
        <View style={styles.headerSide} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.timerLabel}>WINDOW TO PAY</Text>
          {/* countdown numerals — a sanctioned accent use */}
          <Text style={styles.timer}>{label}</Text>
          <Text style={styles.timerHint}>Same-day quest. Closes when tonight&apos;s booking window does, not a flat 24h.</Text>
        </View>

        <Card mode="dusk" style={styles.card}>
          <Text style={styles.questName}>{QUEST.name}</Text>
          <Text style={styles.questSub}>${QUEST.priceEach} each · refunded in full if the crew doesn&apos;t complete</Text>
          <View style={styles.avatars}>
            {CREW.map((m) => (
              <PayAvatar key={m.id} initials={m.initials} paid={paidIds.includes(m.id)} />
            ))}
          </View>
          <Text style={styles.paidCount}>{paidCount} of {total} paid</Text>
        </Card>

        <View style={styles.roster}>
          {CREW.map((m) => {
            const paid = paidIds.includes(m.id);
            return (
              <View key={m.id} style={styles.rosterRow}>
                <Text style={styles.rosterName}>
                  {m.name}
                  {m.isCurrentUser ? ' (you)' : ''}
                </Text>
                {paid ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Feather name="check-circle" size={15} color={duskPalette.success} />
                    <Text style={[styles.rosterState, { color: duskPalette.success }]}>Paid</Text>
                  </View>
                ) : (
                  <Text style={[styles.rosterState, { color: duskPalette.textMuted }]}>Waiting…</Text>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        {!currentUserPaid ? (
          <Button mode="dusk" height={54} label={`Pay my share · $${QUEST.priceEach}`} onPress={payCurrentUser} />
        ) : allPaid ? (
          <Button mode="dusk" height={54} variant="secondary" label="Everyone's in, building your night" icon="check" onPress={() => {}} />
        ) : (
          <View style={styles.confirmed}>
            <Feather name="check-circle" size={18} color={duskPalette.success} />
            <Text style={styles.confirmedTxt}>Payment confirmed · waiting on the crew</Text>
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  headerSide: { width: 24, alignItems: 'flex-start' },
  headerTitle: { fontFamily: Fonts.bodyBold, fontSize: 15, color: duskPalette.textPrimary },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },

  timerLabel: { fontFamily: Fonts.bodyBold, fontSize: 11, letterSpacing: 1.4, color: duskPalette.textMuted },
  timer: { fontFamily: Fonts.display, fontSize: 46, color: duskPalette.accent, marginTop: 8 },
  timerHint: { fontFamily: Fonts.body, fontSize: 12.5, lineHeight: 18, color: duskPalette.textMuted, marginTop: 8, textAlign: 'center', maxWidth: 300 },

  card: { padding: 20, marginTop: 28, alignItems: 'center' },
  questName: { fontFamily: Fonts.display, fontSize: 19, color: duskPalette.textPrimary, textAlign: 'center' },
  questSub: { fontFamily: Fonts.body, fontSize: 12.5, color: duskPalette.textMuted, marginTop: 6, marginBottom: 16, textAlign: 'center' },
  avatars: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  paidCount: { fontFamily: Fonts.bodyMedium, fontSize: 14, color: duskPalette.textMuted, marginTop: 14 },

  roster: { marginTop: 22 },
  rosterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: duskPalette.textMuted,
  },
  rosterName: { fontFamily: Fonts.bodyMedium, fontSize: 15, color: duskPalette.textPrimary },
  rosterState: { fontFamily: Fonts.bodyMedium, fontSize: 13.5 },

  footer: { paddingHorizontal: 24, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: duskPalette.textMuted },
  confirmed: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16 },
  confirmedTxt: { fontFamily: Fonts.bodyMedium, fontSize: 14, color: duskPalette.textMuted },
});
