/**
 * Quest flow — live majority vote. Nature × Warm. Bars drift in "real time" via
 * useVoteSim; ties resolve to the cheaper option. Confirm → schedule step.
 */
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FlowHeader, WarmButton } from '@/components/warm';
import { nw } from '@/theme/natureWarm';
import { useVoteSim, VOTE_OPTIONS } from './_questSim';

export default function QuestVote() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { counts, leaderId, setUserVote, userVote, total } = useVoteSim('golf');

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <FlowHeader title="Vote" onBack={() => router.back()} />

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
                        { width: `${total ? (count / total) * 100 : 0}%`, backgroundColor: leading ? nw.color.ember : nw.color.emberDeep },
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
        <WarmButton label="Confirm vote" onPress={() => router.push('/quest-schedule')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  content: { paddingHorizontal: 22, paddingBottom: 24 },
  h1: { fontFamily: nw.font.serif, fontSize: 27, lineHeight: 32, color: nw.color.cream, marginTop: 8 },
  sub: { fontFamily: nw.font.body, fontSize: 14, lineHeight: 20, color: nw.color.creamDim, marginTop: 10 },

  opt: {
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderRadius: nw.radius.card,
    padding: 18,
  },
  optMine: { borderColor: nw.color.ember, borderWidth: 1.5 },
  optHead: { flexDirection: 'row', alignItems: 'center' },
  optName: { flex: 1, fontFamily: nw.font.serifMid, fontSize: 17, color: nw.color.cream },
  leadPill: { backgroundColor: 'rgba(232,150,90,0.16)', borderRadius: nw.radius.pill, paddingHorizontal: 9, height: 22, justifyContent: 'center', marginRight: 10 },
  leadTxt: { fontFamily: nw.font.bodyBold, fontSize: 10.5, color: nw.color.ember },
  price: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.cream },

  barRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  track: { flex: 1, height: 6, borderRadius: nw.radius.pill, backgroundColor: nw.color.surfaceAlt, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: nw.radius.pill },
  count: { fontFamily: nw.font.body, fontSize: 12, color: nw.color.sage, marginLeft: 10 },

  footNote: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.sage, marginTop: 18, textAlign: 'center' },
  footer: { paddingHorizontal: 22, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: nw.color.line },
});
