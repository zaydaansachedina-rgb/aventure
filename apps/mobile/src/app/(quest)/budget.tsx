/**
 * Quest flow — Your budget. Private per-member range picker. Nature × Warm.
 */
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FlowHeader, WarmButton } from '@/components/warm';
import { nw } from '@/theme/natureWarm';

// design/CLAUDE.md says 8%, build brief says 7% — using 7% and flagging in one place.
const SERVICE_FEE_PCT = 7;

const TIERS = [
  { label: 'Easy', range: '$20–40', mid: 30, note: 'Coffee, casual eats, low-key' },
  { label: 'Standard', range: '$40–80', mid: 60, note: 'Dinner + an activity' },
  { label: 'Big night', range: '$80–150', mid: 115, note: 'The full experience' },
];

export default function Budget() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [sel, setSel] = useState(1);

  const tier = TIERS[sel];
  const fee = Math.round((tier.mid * SERVICE_FEE_PCT) / 100);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <FlowHeader title="Your budget" onBack={() => router.back()} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.h1}>What feels right tonight?</Text>
        <Text style={styles.sub}>
          Private. No one sees what you pick, not even the leader. We pool the crew&apos;s ranges to find options.
        </Text>

        <View style={{ marginTop: 24, gap: 12 }}>
          {TIERS.map((t, i) => {
            const active = sel === i;
            return (
              <Pressable
                key={t.label}
                onPress={() => setSel(i)}
                style={[styles.tier, active && styles.tierActive]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tierLabel}>{t.label}</Text>
                  <Text style={styles.tierNote}>{t.note}</Text>
                </View>
                <Text style={[styles.tierRange, { color: active ? nw.color.ember : nw.color.cream }]}>{t.range}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.feeRow}>
          <Text style={styles.feeTxt}>Aventure service fee · {SERVICE_FEE_PCT}%</Text>
          <Text style={styles.feeTxt}>≈ ${fee} on a {tier.range} night</Text>
        </View>
        <Text style={styles.feeHint}>
          The {SERVICE_FEE_PCT}% fee is the only thing Aventure charges, added transparently at checkout, refunded in
          full if the quest is cancelled.
        </Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <WarmButton label="Lock in my budget" onPress={() => router.push('/quest-vote')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  content: { paddingHorizontal: 22, paddingBottom: 24 },
  h1: { fontFamily: nw.font.serif, fontSize: 27, lineHeight: 32, color: nw.color.cream, marginTop: 8 },
  sub: { fontFamily: nw.font.body, fontSize: 14, lineHeight: 20, color: nw.color.creamDim, marginTop: 10 },

  tier: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderRadius: nw.radius.card,
    padding: 18,
  },
  tierActive: { borderColor: nw.color.ember, borderWidth: 1.5 },
  tierLabel: { fontFamily: nw.font.serifMid, fontSize: 17, color: nw.color.cream },
  tierNote: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.creamDim, marginTop: 3 },
  tierRange: { fontFamily: nw.font.bodyBold, fontSize: 15 },

  feeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, paddingHorizontal: 4 },
  feeTxt: { fontFamily: nw.font.body, fontSize: 12, color: nw.color.sage },
  feeHint: { fontFamily: nw.font.body, fontSize: 12, lineHeight: 17, color: nw.color.sage, marginTop: 8, paddingHorizontal: 4 },

  footer: { paddingHorizontal: 22, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: nw.color.line },
});
