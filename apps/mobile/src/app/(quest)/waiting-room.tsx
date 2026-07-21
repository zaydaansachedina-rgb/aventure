/**
 * Quest flow — waiting room. Nature × Warm. Crew pays into escrow; avatars fill in
 * as each member pays. When the crew is fully funded, AI booking fires. Timer =
 * min(24h, lead cutoff). Sim logic unchanged (useWaitingRoomSim / useCountdown).
 */
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FlowHeader, WarmButton } from '@/components/warm';
import { nw } from '@/theme/natureWarm';
import { CREW, QUEST, questDeadline, useCountdown, useWaitingRoomSim } from './_questSim';

function PayAvatar({ initials, paid, size = 46 }: { initials: string; paid: boolean; size?: number }) {
  const pop = useRef(new Animated.Value(paid ? 1 : 0)).current;
  useEffect(() => {
    if (paid) Animated.spring(pop, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }).start();
  }, [paid, pop]);
  const scale = pop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.18, 1] });
  const ringColor = paid ? nw.color.success : nw.color.line;
  const fill = paid ? nw.color.success : nw.color.surfaceAlt;
  return (
    <Animated.View style={{ backgroundColor: ringColor, borderRadius: (size + 8) / 2, padding: 2, margin: 5, transform: [{ scale }] }}>
      <View style={{ backgroundColor: nw.color.surface, borderRadius: (size + 4) / 2, padding: 2 }}>
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: fill, alignItems: 'center', justifyContent: 'center' }}>
          {paid ? (
            <Feather name="check" size={size * 0.5} color={nw.color.base} />
          ) : (
            <Text style={{ color: nw.color.cream, fontFamily: nw.font.bodyBold, fontSize: size * 0.34 }}>{initials}</Text>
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
    <View style={styles.root}>
      <StatusBar style="dark" />
      <FlowHeader title="Waiting room" onBack={() => router.back()} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.timerLabel}>WINDOW TO PAY</Text>
          <Text style={styles.timer}>{label}</Text>
          <Text style={styles.timerHint}>Same-day quest. Closes when tonight&apos;s booking window does, not a flat 24h.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.questName}>{QUEST.name}</Text>
          <Text style={styles.questSub}>${QUEST.priceEach} each · refunded in full if the crew doesn&apos;t complete</Text>
          <View style={styles.avatars}>
            {CREW.map((m) => (
              <PayAvatar key={m.id} initials={m.initials} paid={paidIds.includes(m.id)} />
            ))}
          </View>
          <Text style={styles.paidCount}>{paidCount} of {total} paid</Text>
        </View>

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
                    <Feather name="check-circle" size={15} color={nw.color.success} />
                    <Text style={[styles.rosterState, { color: nw.color.success }]}>Paid</Text>
                  </View>
                ) : (
                  <Text style={[styles.rosterState, { color: nw.color.sage }]}>Waiting…</Text>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        {!currentUserPaid ? (
          <WarmButton label={`Pay my share · $${QUEST.priceEach}`} onPress={payCurrentUser} />
        ) : allPaid ? (
          <WarmButton label="Everyone's in, building your night" icon="check" variant="secondary" onPress={() => {}} />
        ) : (
          <View style={styles.confirmed}>
            <Feather name="check-circle" size={18} color={nw.color.success} />
            <Text style={styles.confirmedTxt}>Payment confirmed · waiting on the crew</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },

  timerLabel: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 1.4, color: nw.color.sage },
  timer: { fontFamily: nw.font.serif, fontSize: 46, color: nw.color.cream, marginTop: 8 },
  timerHint: { fontFamily: nw.font.body, fontSize: 12.5, lineHeight: 18, color: nw.color.sage, marginTop: 8, textAlign: 'center', maxWidth: 300 },

  card: {
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderRadius: nw.radius.card,
    padding: 20,
    marginTop: 28,
    alignItems: 'center',
  },
  questName: { fontFamily: nw.font.serifMid, fontSize: 19, color: nw.color.cream, textAlign: 'center' },
  questSub: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.creamDim, marginTop: 6, marginBottom: 16, textAlign: 'center' },
  avatars: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  paidCount: { fontFamily: nw.font.bodyMed, fontSize: 14, color: nw.color.creamDim, marginTop: 14 },

  roster: { marginTop: 22 },
  rosterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: nw.color.line,
  },
  rosterName: { fontFamily: nw.font.bodyMed, fontSize: 15, color: nw.color.cream },
  rosterState: { fontFamily: nw.font.bodyMed, fontSize: 13.5 },

  footer: { paddingHorizontal: 24, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: nw.color.line },
  confirmed: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16 },
  confirmedTxt: { fontFamily: nw.font.bodyMed, fontSize: 14, color: nw.color.creamDim },
});
