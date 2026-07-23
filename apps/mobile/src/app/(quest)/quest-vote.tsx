/**
 * Quest flow — live majority vote. DUSK MODE (docs/build-tasks.md Task 6): one of
 * the four high-emotion screens. Bars drift in "real time" via useVoteSim; ties
 * resolve to the cheaper option. Confirm → schedule step.
 * Accent on this screen marks the leading option (fill, "Leading" pill, selected
 * border) and the CTA. Non-leading options use muted/neutral fills — never
 * success: winning the vote is not "paid/confirmed".
 */
import { Stack, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Screen } from '@/components/ui';
import { Fonts, duskPalette } from '@/constants/theme';
import { useVoteSim, VOTE_OPTIONS } from './_questSim';

export default function QuestVote() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { counts, leaderId, setUserVote, userVote, total } = useVoteSim('golf');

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
        <Text style={styles.headerTitle}>Vote</Text>
        <View style={styles.headerSide} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.h1}>Pick tonight&apos;s quest.</Text>
        <Text style={styles.sub}>
          Least to most expensive · real-time · majority wins · ties go to the cheaper option.
        </Text>

        <View style={{ marginTop: 22, gap: 12 }}>
          {VOTE_OPTIONS.map((o) => {
            const mine = userVote === o.id;
            const count = counts[o.id] ?? 0;
            const leading = leaderId === o.id;
            return (
              <Pressable key={o.id} onPress={() => setUserVote(o.id)} style={[styles.opt, mine && styles.optMine]}>
                <View style={styles.optHead}>
                  <Text style={styles.optName}>{o.name}</Text>
                  {leading && (
                    <View style={styles.leadPill}>
                      <Text style={styles.leadTxt}>Leading</Text>
                    </View>
                  )}
                  <Text style={styles.price}>${o.price}</Text>
                </View>
                <View style={styles.barRow}>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        // leading = accent; everyone else muted/neutral (NOT success).
                        { width: `${total ? (count / total) * 100 : 0}%`, backgroundColor: leading ? duskPalette.accent : duskPalette.textMuted },
                      ]}
                    />
                  </View>
                  <Text style={styles.count}>
                    {count} / {total}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.footNote}>Crew chat unlocks the moment the vote closes.</Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Button mode="dusk" height={54} label="Confirm vote" onPress={() => router.push('/quest-schedule')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  headerSide: { width: 24, alignItems: 'flex-start' },
  headerTitle: { fontFamily: Fonts.bodyBold, fontSize: 15, color: duskPalette.textPrimary },
  content: { paddingHorizontal: 22, paddingBottom: 24 },
  h1: { fontFamily: Fonts.displayBold, fontSize: 27, lineHeight: 32, color: duskPalette.textPrimary, marginTop: 8 },
  sub: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 20, color: duskPalette.textMuted, marginTop: 10 },

  opt: {
    backgroundColor: duskPalette.surfaceRaised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: duskPalette.textMuted,
    borderRadius: 8,
    padding: 18,
  },
  optMine: { borderColor: duskPalette.accent, borderWidth: 1.5 },
  optHead: { flexDirection: 'row', alignItems: 'center' },
  optName: { flex: 1, fontFamily: Fonts.display, fontSize: 17, color: duskPalette.textPrimary },
  leadPill: { backgroundColor: 'rgba(232,85,127,0.16)', borderRadius: 100, paddingHorizontal: 9, height: 22, justifyContent: 'center', marginRight: 10 },
  leadTxt: { fontFamily: Fonts.bodyBold, fontSize: 10.5, color: duskPalette.accent },
  price: { fontFamily: Fonts.bodyBold, fontSize: 15, color: duskPalette.textPrimary },

  barRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  track: { flex: 1, height: 6, borderRadius: 100, backgroundColor: duskPalette.background, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 100 },
  count: { fontFamily: Fonts.body, fontSize: 12, color: duskPalette.textMuted, marginLeft: 10 },

  footNote: { fontFamily: Fonts.body, fontSize: 12.5, color: duskPalette.textMuted, marginTop: 18, textAlign: 'center' },
  footer: { paddingHorizontal: 22, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: duskPalette.textMuted },
});
