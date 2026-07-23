/**
 * Quests tab — every quest across ALL the user's crews. A top segmented control
 * switches between LIVE / SCHEDULED / PENDING; only the selected group's quests
 * show below. Each segment carries a count badge. Defaults to Live.
 */
import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { QuestListCard } from '@/components/home/QuestBits';
import { WarmHeader, WarmScreen } from '@/components/warm';
import { MY_QUESTS, QuestStatus, byStatus } from '@/data/quests';
import { nw } from '@/theme/natureWarm';

const TABS: { status: QuestStatus; label: string; empty: string; emptyIcon: keyof typeof Feather.glyphMap }[] = [
  { status: 'live', label: 'Live', empty: 'Nothing live right now.', emptyIcon: 'moon' },
  { status: 'scheduled', label: 'Scheduled', empty: 'No scheduled nights yet.', emptyIcon: 'calendar' },
  { status: 'pending', label: 'Pending', empty: 'No quests waiting on payment.', emptyIcon: 'clock' },
];

export default function Quests() {
  const [active, setActive] = useState<QuestStatus>('live');
  const current = TABS.find((t) => t.status === active)!;
  const quests = byStatus(active, MY_QUESTS);

  return (
    <WarmScreen>
      <WarmHeader title="Quests" subtitle="Every quest across your crews." />

      {/* segmented control with count badges */}
      <View style={styles.segment}>
        {TABS.map((t) => {
          const on = t.status === active;
          const count = byStatus(t.status, MY_QUESTS).length;
          return (
            <Pressable key={t.status} style={[styles.seg, on && styles.segOn]} onPress={() => setActive(t.status)}>
              <Text style={[styles.segTxt, on && styles.segTxtOn]}>{t.label}</Text>
              <View style={[styles.badge, on && styles.badgeOn]}>
                <Text style={[styles.badgeTxt, on && styles.badgeTxtOn]}>{count}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {quests.length === 0 ? (
          <View style={styles.empty}>
            <Feather name={current.emptyIcon} size={15} color={nw.color.sage} />
            <Text style={styles.emptyTxt}>{current.empty}</Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {quests.map((q) => (
              <QuestListCard key={q.id} quest={q} />
            ))}
          </View>
        )}
      </ScrollView>
    </WarmScreen>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginBottom: 18 },
  seg: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 40,
    borderRadius: nw.radius.pill,
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
  },
  segOn: { backgroundColor: 'rgba(232,85,127,0.16)', borderColor: 'rgba(232,85,127,0.4)' },
  segTxt: { fontFamily: nw.font.bodyMed, fontSize: 13, color: nw.color.sage },
  segTxtOn: { fontFamily: nw.font.bodyBold, color: nw.color.ember },
  badge: {
    minWidth: 20,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: nw.color.surfaceAlt,
  },
  badgeOn: { backgroundColor: nw.color.ember },
  badgeTxt: { fontFamily: nw.font.bodyBold, fontSize: 11, color: nw.color.sage },
  badgeTxtOn: { color: nw.color.emberInk },

  content: { paddingHorizontal: 20, paddingTop: 2, paddingBottom: 40 },
  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderStyle: 'dashed',
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  emptyTxt: { fontFamily: nw.font.body, fontSize: 13.5, color: nw.color.sage },
});
