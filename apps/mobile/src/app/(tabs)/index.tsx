/**
 * Home — Nature × Warm. TWO states (scheduled quests now live in the Quests tab):
 *   live → HomeLive  (timeline w/ pulsing NOW node)
 *   idle → HomeIdle  (dashboard + "Start a quest" invitation)
 *
 * The state is derived from the data (a live quest → live, else idle). In
 * development builds only (`__DEV__`), a toggle forces either state so both can
 * be compared on-device; release builds never render it. The chat bar stays
 * pinned above the tab bar.
 */
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HomeIdle from '@/components/home/HomeIdle';
import HomeLive from '@/components/home/HomeLive';
import { ChatBar } from '@/components/home/parts';
import { MY_QUESTS } from '@/data/quests';
import { nw } from '@/theme/natureWarm';

type HomeView = 'live' | 'idle';
const SEGMENTS: { key: HomeView; label: string }[] = [
  { key: 'live', label: 'Live' },
  { key: 'idle', label: 'Idle' },
];

export default function Home() {
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<HomeView>(() => (MY_QUESTS.some((q) => q.status === 'live') ? 'live' : 'idle'));

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />

      {/* DEV state toggle. Gated on __DEV__ so it never reaches a real user (M75).
          Release builds keep the same top inset via the spacer below. */}
      {__DEV__ ? (
        <View style={[styles.devStrip, { paddingTop: insets.top + 8 }]}>
          <View style={styles.segment}>
            {SEGMENTS.map((s) => {
              const on = view === s.key;
              return (
                <Pressable key={s.key} style={[styles.segBtn, on && styles.segBtnOn]} onPress={() => setView(s.key)}>
                  <Text style={[styles.segTxt, on && styles.segTxtOn]}>{s.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <LabLink />
        </View>
      ) : (
        <View style={{ paddingTop: insets.top }} />
      )}

      <View style={{ flex: 1 }}>{view === 'live' ? <HomeLive /> : <HomeIdle />}</View>

      {/* chat bar — flex child at the bottom, sits directly above the tab bar */}
      <ChatBar />
    </KeyboardAvoidingView>
  );
}

/** Temporary shortcut back to the layout lab so it stays reachable. */
function LabLink() {
  const router = useRouter();
  return (
    <Pressable style={styles.labLink} onPress={() => router.push('/layout-picker')}>
      <Feather name="grid" size={13} color={nw.color.sage} />
      <Text style={styles.labTxt}>Lab</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },

  devStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderRadius: nw.radius.pill,
    padding: 3,
  },
  segBtn: { paddingHorizontal: 16, height: 30, borderRadius: nw.radius.pill, alignItems: 'center', justifyContent: 'center' },
  segBtnOn: { backgroundColor: 'rgba(232,85,127,0.16)' },
  segTxt: { fontFamily: nw.font.bodyMed, fontSize: 12.5, color: nw.color.sage },
  segTxtOn: { fontFamily: nw.font.bodyBold, color: nw.color.ember },

  labLink: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, height: 30 },
  labTxt: { fontFamily: nw.font.bodyMed, fontSize: 12.5, color: nw.color.sage },
});
