/**
 * Quest detail — the home base for a scheduled/live quest. A primary destination,
 * so it's a full-screen horizontal push (see root _layout), NOT a dimmed sheet:
 * full-bleed warm surface, back chevron top-left, back returns to whatever opened
 * it (Home, the Quests tab, or a Crew page).
 *
 * Three tabs under a segmented control:
 *   Now        — leads with the MEETUP / STARTING POINT block + Navigate, then
 *                what to do, reservation, and step-by-step.
 *   Full quest — the run of stops.
 *   Crew chat  — the shared crew-chat surface (same thread as the Crews-tab chat).
 *
 * Mode decision (docs/build-tasks.md, Task 4): this screen is deliberately
 * LIGHT mode, even though it is reached right after the (dusk) reveal. It is
 * the quest's practical home base — logistics, chat, directions — i.e.
 * ordinary navigation, not one of the four high-emotion dusk moments (reveal,
 * waiting room, timeout, vote). Its entry transition is the same cross-fade
 * used at every light/dusk boundary; because the option is static it also
 * fades when entered from light screens (Home / Quests / Crew), which is
 * accepted — this screen is conceptually the reveal's continuation.
 */
import { Feather } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CrewChatPanel } from '@/components/CrewChatPanel';
import { CREWS } from '@/data/crews';
import { nw } from '@/theme/natureWarm';

const TABS = ['Now', 'Full quest', 'Crew chat'] as const;

// The live quest belongs to "The Usual Suspects" — its crew chat is the same shared
// thread the Crews tab shows for that crew, so messages stay in sync. Read off
// CREWS directly (not a duplicated literal) — chatStore seeds its threads
// keyed by crew.id, so this has to track whatever that id actually is.
const QUEST_CREW_ID = CREWS[0].id;

type Stop = {
  name: string;
  venue: string;
  time: string;
  meetTime: string; // when to be there — a touch before `time`
  address: string;
  what: string;
  confirmation: string;
  party: string;
  status: 'done' | 'now' | 'upcoming';
};

const STOPS: Stop[] = [
  {
    name: 'Cocktails at The Cloak Bar',
    venue: 'The Cloak Bar',
    time: '8:00 PM',
    meetTime: '7:45 PM',
    address: '49 Tank House Lane, Distillery District',
    what: 'A hidden speakeasy behind the bookshelf. Ask for the Aventure table and your first round is on the house.',
    confirmation: '#AVTR-4821',
    party: 'Table for 6',
    status: 'now',
  },
  {
    name: 'Dinner at Gusto 101',
    venue: 'Gusto 101',
    time: '9:15 PM',
    meetTime: '9:15 PM',
    address: '101 Portland St',
    what: 'Family-style Italian. The kitchen knows you’re coming, so just sit down and share.',
    confirmation: '#AVTR-4822',
    party: 'Table for 6',
    status: 'upcoming',
  },
  {
    name: 'Late-night arcade at Tilt',
    venue: 'Tilt Arcade Bar',
    time: '11:00 PM',
    meetTime: '11:00 PM',
    address: '785 Queen St W',
    what: 'Open bar tab + a stack of tokens waiting at the counter under your crew name.',
    confirmation: '#AVTR-4823',
    party: 'Reserved booth',
    status: 'upcoming',
  },
];

export default function QuestCommand() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState(0);

  return (
    <View style={styles.root}>
      {/* Light screen (see mode decision above); cross-fade marks the
          dusk → light boundary crossing from the reveal. */}
      <Stack.Screen options={{ animation: 'fade' }} />
      <StatusBar style="dark" />

      {/* header — back chevron top-left, full-bleed warm surface behind */}
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Feather name="chevron-left" size={24} color={nw.color.cream} />
        </Pressable>
        <Text style={styles.headerTitle}>Tonight’s quest</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* segmented control */}
      <View style={styles.segment}>
        {TABS.map((t, i) => {
          const on = tab === i;
          return (
            <Pressable key={t} onPress={() => setTab(i)} style={[styles.seg, on && styles.segOn]}>
              <Text style={[styles.segTxt, on && styles.segTxtOn]}>{t}</Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 0 && <NowTab router={router} />}
      {tab === 1 && <FullQuestTab />}
      {tab === 2 && (
        <CrewChatPanel crewId={QUEST_CREW_ID} placeholder="Message the crew…" keyboardVerticalOffset={insets.top + 8} />
      )}
    </View>
  );
}

/* ------------------------------------------------------------------- Now */
function NowTab({ router }: { router: ReturnType<typeof useRouter> }) {
  const idx = STOPS.findIndex((s) => s.status === 'now');
  const stop = idx >= 0 ? STOPS[idx] : STOPS[0];
  const isFirst = (idx < 0 ? 0 : idx) === 0;
  // First stop of the night → "Where to meet"; a later live stop → "Happening now".
  const meetLabel = isFirst ? 'Where to meet' : 'Happening now';

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* MEETUP / STARTING POINT — the most useful thing when a stop is live: where
          to be and how to get there. Leads the tab, above "What to do". */}
      <View style={styles.meetCard}>
        <View style={styles.meetLabelRow}>
          <Feather name="map-pin" size={13} color={nw.color.ember} />
          <Text style={styles.meetLabel}>{meetLabel.toUpperCase()}</Text>
        </View>
        <Text style={styles.meetVenue}>{stop.venue}</Text>
        <Text style={styles.meetAddr}>{stop.address}</Text>

        <View style={styles.meetTimeRow}>
          <Feather name="clock" size={14} color={nw.color.sage} />
          <Text style={styles.meetTimeTxt}>
            {isFirst ? `Meet by ${stop.meetTime}` : `Since ${stop.time}`}
          </Text>
        </View>

        <Pressable style={styles.navBtn} onPress={() => router.push('/between-stops')}>
          <Feather name="navigation" size={17} color={nw.color.emberInk} />
          <Text style={styles.navBtnTxt}>Navigate</Text>
        </Pressable>
      </View>

      <Text style={styles.blockLabel}>WHAT TO DO</Text>
      <View style={styles.card}>
        <Text style={styles.bodyTxt}>{stop.what}</Text>
      </View>

      <Text style={styles.blockLabel}>RESERVATION</Text>
      <View style={styles.card}>
        <View style={styles.reservationRow}>
          <View>
            <Text style={styles.metaLabel}>Party</Text>
            <Text style={styles.metaValue}>
              {stop.party} · {stop.time}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.metaLabel}>Confirmation</Text>
            <Text style={[styles.metaValue, { fontFamily: nw.font.bodyBold }]}>{stop.confirmation}</Text>
          </View>
        </View>
      </View>

      <Pressable
        onPress={() => router.push('/step-by-step-instructions')}
        style={styles.stepRow}>
        <Feather name="list" size={16} color={nw.color.secondary} />
        <Text style={styles.stepTxt}>Step-by-step instructions</Text>
      </Pressable>
    </ScrollView>
  );
}

/* ------------------------------------------------------------ Full quest */
function FullQuestTab() {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {STOPS.map((s, i) => {
        const isNow = s.status === 'now';
        const isDone = s.status === 'done';
        return (
          <View
            key={s.name}
            style={[
              styles.card,
              { marginBottom: 12, opacity: isDone ? 0.55 : 1 },
              isNow && styles.cardNow,
            ]}>
            <View style={styles.stopHead}>
              <Text style={[styles.stopKicker, { color: isNow ? nw.color.ember : nw.color.sage }]}>
                {isDone ? 'DONE' : isNow ? 'NOW' : `STOP ${i + 1}`}
              </Text>
              <Text style={styles.stopTime}>{s.time}</Text>
            </View>
            <Text style={styles.stopName}>{s.name}</Text>
            <Text style={styles.meetAddr}>{s.address}</Text>
          </View>
        );
      })}
      <Text style={styles.footNote}>More to come as the night unfolds.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  back: { width: 24, alignItems: 'flex-start' },
  headerTitle: { fontFamily: nw.font.serifMid, fontSize: 17, color: nw.color.cream },

  segment: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingBottom: 16 },
  seg: {
    flex: 1,
    height: 40,
    borderRadius: nw.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
  },
  segOn: { backgroundColor: nw.color.secondary, borderColor: nw.color.secondary },
  segTxt: { fontFamily: nw.font.bodyMed, fontSize: 13, color: nw.color.sage },
  segTxtOn: { fontFamily: nw.font.bodyBold, color: '#FFFFFF' },

  content: { padding: 20, paddingBottom: 40 },

  // Meetup / starting point block
  meetCard: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: 1,
    borderColor: 'rgba(232,85,127,0.30)',
    padding: 18,
  },
  meetLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  meetLabel: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 1.4, color: nw.color.ember },
  meetVenue: { fontFamily: nw.font.serif, fontSize: 24, lineHeight: 29, color: nw.color.cream },
  meetAddr: { fontFamily: nw.font.body, fontSize: 13.5, color: nw.color.creamDim, marginTop: 5 },
  meetTimeRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 12 },
  meetTimeTxt: { fontFamily: nw.font.bodyMed, fontSize: 13.5, color: nw.color.cream },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    height: 54,
    borderRadius: 14,
    backgroundColor: nw.color.ember,
    marginTop: 16,
  },
  navBtnTxt: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.emberInk },

  blockLabel: {
    fontFamily: nw.font.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: nw.color.sage,
    marginTop: 26,
    marginBottom: 12,
  },
  card: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 18,
  },
  cardNow: { borderColor: 'rgba(232,85,127,0.35)', borderWidth: 1.5 },
  bodyTxt: { fontFamily: nw.font.body, fontSize: 14.5, lineHeight: 23, color: nw.color.cream },

  reservationRow: { flexDirection: 'row', justifyContent: 'space-between' },
  metaLabel: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.sage },
  metaValue: { fontFamily: nw.font.bodyMed, fontSize: 14.5, color: nw.color.cream, marginTop: 4 },

  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20 },
  stepTxt: { fontFamily: nw.font.bodyBold, fontSize: 14.5, color: nw.color.secondary },

  stopHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stopKicker: { fontFamily: nw.font.bodyBold, fontSize: 10.5, letterSpacing: 1 },
  stopTime: { fontFamily: nw.font.body, fontSize: 13, color: nw.color.sage },
  stopName: { fontFamily: nw.font.serifMid, fontSize: 18, color: nw.color.cream, marginTop: 6 },
  footNote: { fontFamily: nw.font.body, fontSize: 13, color: nw.color.sage, textAlign: 'center', marginTop: 8 },
});
