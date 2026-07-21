/**
 * Shared quest UI in the Nature × Warm theme — used on Home ("Your quests" rail)
 * and on each crew page (vertical list). One card, two layouts, driven by the
 * Quest model in src/data/quests.ts. Status → color: live=ember, scheduled=sage
 * green (locked/paid), pending=muted (waiting).
 */
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatars } from '@/components/home/parts';
import { Quest, QuestStatus, fmtTime, fmtTimeLeft, fmtWhen, relativeDays } from '@/data/quests';
import { nw } from '@/theme/natureWarm';

const STATUS: Record<QuestStatus, { label: string; color: string; tint: string }> = {
  live: { label: 'LIVE', color: nw.color.ember, tint: 'rgba(232,150,90,0.14)' },
  scheduled: { label: 'SCHEDULED', color: nw.color.success, tint: 'rgba(127,176,105,0.14)' },
  pending: { label: 'PENDING', color: nw.color.sage, tint: 'rgba(159,179,154,0.12)' },
};

export function QuestStatusPill({ status }: { status: QuestStatus }) {
  const s = STATUS[status];
  return (
    <View style={[styles.pill, { backgroundColor: s.tint }]}>
      <View style={[styles.pillDot, { backgroundColor: s.color }]} />
      <Text style={[styles.pillTxt, { color: s.color }]}>{s.label}</Text>
    </View>
  );
}

/** The status-specific one-liner under the title. */
function detailLine(q: Quest): string {
  if (q.status === 'live') return `Now · Stop ${q.currentStop + 1} of ${q.stops.length}`;
  if (q.status === 'scheduled') return `${relativeDays(q.startAt)} · ${fmtTime(q.startAt)}`;
  return `${q.paidCount}/${q.crewSize} paid · waiting on crew`;
}

function routeFor(q: Quest): string {
  if (q.status === 'pending') return '/waiting-room';
  return '/quest-command'; // scheduled + live hub (placeholder until a detail screen exists)
}

export function QuestCard({ quest, style }: { quest: Quest; style?: object }) {
  const router = useRouter();
  return (
    <Pressable style={[styles.card, style]} onPress={() => router.push(routeFor(quest) as never)}>
      <View style={styles.cardTop}>
        <QuestStatusPill status={quest.status} />
        <Text style={styles.crew}>{quest.crew}</Text>
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {quest.title}
      </Text>
      <Text style={styles.detail}>{detailLine(quest)}</Text>
      <View style={styles.cardFoot}>
        <Avatars items={quest.avatars} more={quest.more} size={26} ring={nw.color.surface} />
        <Feather name="arrow-up-right" size={16} color={nw.color.sage} />
      </View>
    </Pressable>
  );
}

/**
 * Full-width quest card for vertical lists (Quests tab, crew page). Richer than
 * the rail card: shows date/time and a status-specific footer — a countdown for
 * scheduled, a pay-progress bar for pending, current stop for live.
 */
export function QuestListCard({ quest }: { quest: Quest }) {
  const router = useRouter();
  const s = STATUS[quest.status];
  return (
    <Pressable style={styles.listCard} onPress={() => router.push(routeFor(quest) as never)}>
      <View style={styles.listTop}>
        <QuestStatusPill status={quest.status} />
        <View style={styles.crewTag}>
          <Feather name="users" size={12} color={nw.color.sage} />
          <Text style={styles.crewTagTxt}>{quest.crew}</Text>
        </View>
      </View>

      <Text style={styles.listTitle}>{quest.title}</Text>
      <Text style={styles.listWhen}>{fmtWhen(quest.startAt)}</Text>

      {quest.status === 'live' && (
        <View style={styles.listFoot}>
          <Text style={[styles.footStrong, { color: nw.color.ember }]}>
            Stop {quest.currentStop + 1} of {quest.stops.length} · happening now
          </Text>
          <Avatars items={quest.avatars} more={quest.more} size={26} ring={nw.color.surface} />
        </View>
      )}

      {quest.status === 'scheduled' && (
        <View style={styles.listFoot}>
          <View style={[styles.countChip, { borderColor: s.color }]}>
            <Feather name="clock" size={12} color={s.color} />
            <Text style={[styles.countChipTxt, { color: s.color }]}>{relativeDays(quest.startAt)}</Text>
          </View>
          <Avatars items={quest.avatars} more={quest.more} size={26} ring={nw.color.surface} />
        </View>
      )}

      {quest.status === 'pending' && (
        <View style={styles.pendingWrap}>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${((quest.paidCount ?? 0) / (quest.crewSize || 1)) * 100}%` },
              ]}
            />
          </View>
          <View style={styles.pendingRow}>
            <Text style={styles.pendingTxt}>
              {quest.paidCount} of {quest.crewSize} paid
              {quest.payDeadlineAt ? ` · ${fmtTimeLeft(quest.payDeadlineAt)}` : ''}
            </Text>
            <Avatars items={quest.avatars} more={quest.more} size={26} ring={nw.color.surface} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

/**
 * Home — horizontal "Your quests" rail across all the user's crews. Grounded with
 * a hairline top separator so it reads as a deliberate section rather than a strip
 * floating at the bottom of the scroll.
 */
export function YourQuestsRail({ quests, label = 'YOUR QUESTS' }: { quests: Quest[]; label?: string }) {
  if (quests.length === 0) return null;
  return (
    <View style={styles.railSection}>
      <Text style={styles.railLabel}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rail}>
        {quests.map((q) => (
          <QuestCard key={q.id} quest={q} style={styles.railCard} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: nw.radius.pill,
    paddingHorizontal: 9,
    height: 22,
  },
  pillDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  pillTxt: { fontFamily: nw.font.bodyBold, fontSize: 9.5, letterSpacing: 1 },

  card: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 16,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  crew: { fontFamily: nw.font.bodyMed, fontSize: 11.5, color: nw.color.sage, flexShrink: 1, textAlign: 'right', marginLeft: 8 },
  title: { fontFamily: nw.font.serifMid, fontSize: 18, lineHeight: 23, color: nw.color.cream },
  detail: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.creamDim, marginTop: 6 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },

  railSection: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: nw.color.line,
  },
  railLabel: {
    fontFamily: nw.font.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: nw.color.sage,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  rail: { paddingHorizontal: 20, gap: 12, paddingTop: 2 },
  railCard: { width: 240 },

  listCard: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 18,
  },
  listTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  crewTag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  crewTagTxt: { fontFamily: nw.font.bodyMed, fontSize: 12, color: nw.color.sage },
  listTitle: { fontFamily: nw.font.serifMid, fontSize: 20, lineHeight: 25, color: nw.color.cream },
  listWhen: { fontFamily: nw.font.body, fontSize: 13, color: nw.color.creamDim, marginTop: 6 },

  listFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  footStrong: { fontFamily: nw.font.bodyMed, fontSize: 13, flex: 1, marginRight: 10 },
  countChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: nw.radius.pill,
    paddingHorizontal: 11,
    height: 28,
  },
  countChipTxt: { fontFamily: nw.font.bodyBold, fontSize: 12.5 },

  pendingWrap: { marginTop: 16 },
  progressTrack: { height: 6, borderRadius: nw.radius.pill, backgroundColor: nw.color.surfaceAlt, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: nw.radius.pill, backgroundColor: nw.color.ember },
  pendingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  pendingTxt: { fontFamily: nw.font.bodyMed, fontSize: 12.5, color: nw.color.creamDim },
});
