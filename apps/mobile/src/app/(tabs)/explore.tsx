/**
 * Explore — discover public crews. Nature × Warm. A pinned search bar + filter
 * chips over a scrollable feed: "Requested to join" (crews you've asked to join),
 * "Recommended for you", then "More in Toronto".
 *
 * Search filters the feed live by crew name and interests. The join flow is real
 * and guarded: tapping "Request to join" persists a pending request (join-requests
 * store), disables + relabels the button, and moves that crew out of Recommended
 * and into Requested. The state survives navigating away and back (section 6).
 */
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { LayoutAnimation, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, UIManager, View } from 'react-native';
import { Avatars } from '@/components/home/parts';
import { hapticTap } from '@/components/ui';
import { WarmHeader, WarmScreen } from '@/components/warm';
import { useJoinRequests } from '@/data/joinRequests';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { nw } from '@/theme/natureWarm';

// Old Android needs this flag on for LayoutAnimation.
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type PublicCrew = { id: string; name: string; match: number; shared: string; size: number; cat: string; avatars: string[] };

const CATEGORIES = ['All', 'Food', 'Nightlife', 'Outdoors', 'Music', 'Arts', 'Games', 'Fitness'];

const POOL: PublicCrew[] = [
  { id: 'night-market', name: 'Night Market Crew', match: 92, shared: 'Street food · live music · photography', size: 6, cat: 'Food', avatars: ['AL', 'BM', 'CR'] },
  { id: 'trail-error', name: 'Trail & Error', match: 90, shared: 'Hiking · cold plunges · brunch', size: 4, cat: 'Outdoors', avatars: ['DK', 'EN', 'FS'] },
  { id: 'plot-twist', name: 'The Plot Twist', match: 88, shared: 'Board games · horror films · ramen', size: 5, cat: 'Games', avatars: ['GT', 'HV', 'IW'] },
  { id: 'vinyl-vino', name: 'Vinyl & Vino', match: 86, shared: 'Record shops · wine bars · slow evenings', size: 5, cat: 'Music', avatars: ['JR', 'KS', 'LT'] },
  { id: 'sunrise-society', name: 'Sunrise Society', match: 84, shared: 'Run club · rooftop yoga · smoothies', size: 8, cat: 'Fitness', avatars: ['MB', 'NC', 'OD'] },
  { id: 'gallery-hoppers', name: 'Gallery Hoppers', match: 82, shared: 'First-Thursdays · studio tours · espresso', size: 4, cat: 'Arts', avatars: ['PE', 'QF', 'RG'] },
  { id: 'late-checkout', name: 'Late Checkout', match: 80, shared: 'Speakeasies · DJ sets · 2am eats', size: 7, cat: 'Nightlife', avatars: ['SH', 'TI', 'UJ'] },
  { id: 'taco-cart', name: 'Taco Cartographers', match: 78, shared: 'Taquerias · hot sauce · road trips', size: 6, cat: 'Food', avatars: ['VK', 'WL', 'XM'] },
  { id: 'peak-baggers', name: 'Peak Baggers', match: 76, shared: 'Escarpment hikes · bouldering · trail beers', size: 5, cat: 'Outdoors', avatars: ['YN', 'ZO', 'AP'] },
  { id: 'analog-club', name: 'Analog Club', match: 74, shared: 'Film cameras · darkrooms · gallery walks', size: 4, cat: 'Arts', avatars: ['BQ', 'CR', 'DS'] },
  { id: 'basslines', name: 'Basslines', match: 72, shared: 'Warehouse shows · vinyl digs · afters', size: 8, cat: 'Music', avatars: ['ET', 'FU', 'GV'] },
  { id: 'dice-dumplings', name: 'Dice & Dumplings', match: 70, shared: 'Tabletop nights · dim sum · trivia', size: 6, cat: 'Games', avatars: ['HW', 'IX', 'JY'] },
  { id: 'cold-plunge', name: 'Cold Plunge Collective', match: 68, shared: 'Lake swims · saunas · long brunches', size: 5, cat: 'Fitness', avatars: ['KZ', 'LA', 'MB'] },
  { id: 'neon-nights', name: 'Neon Nights', match: 66, shared: 'Karaoke · night markets · rooftop bars', size: 7, cat: 'Nightlife', avatars: ['NC', 'OD', 'PE'] },
];

// Crews already requested before this session (seed). Requests made in-session are
// tracked in the join-requests store and merged into the same section.
type SeedRequested = { id: string; name: string; shared: string; size: number; cat: string; avatars: string[]; requested: string };
const SEED_REQUESTED: SeedRequested[] = [
  { id: 'sourdough', name: 'Sourdough Sundays', shared: 'Baking · farmers markets · slow mornings', size: 5, cat: 'Food', avatars: ['AA', 'BB', 'CC'], requested: 'Requested 2d ago' },
  { id: 'ink-needles', name: 'Ink & Needles', shared: 'Tattoo flash · gallery openings · vinyl', size: 4, cat: 'Arts', avatars: ['DD', 'EE', 'FF'], requested: 'Requested 5h ago' },
];

/** A discovery card with a real, guarded Request-to-join button. */
function CrewCard({
  crew,
  requested,
  onOpen,
  onRequest,
}: {
  crew: PublicCrew;
  requested: boolean;
  onOpen: () => void;
  onRequest: () => void;
}) {
  return (
    <Pressable style={styles.card} onPress={onOpen}>
      <View style={styles.cardHead}>
        <Text style={styles.crewName}>{crew.name}</Text>
        <View style={styles.matchChip}>
          <Text style={styles.matchTxt}>{crew.match}%</Text>
        </View>
      </View>
      <Text style={styles.shared}>{crew.shared}</Text>
      <View style={styles.cardFoot}>
        <Avatars items={crew.avatars} more={`+${crew.size - 3}`} size={28} ring={nw.color.surface} />
        <Text style={styles.members}>{crew.size} members</Text>
      </View>
      <JoinButton requested={requested} onRequest={onRequest} />
    </Pressable>
  );
}

/** A crew you've already requested — Pending styling, no action. */
function RequestedCard({ crew }: { crew: { name: string; shared: string; size: number; avatars: string[]; requested: string } }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <Text style={styles.crewName}>{crew.name}</Text>
        <View style={styles.reqPill}>
          <Feather name="clock" size={11} color={nw.color.sage} />
          <Text style={styles.reqPillTxt}>Pending</Text>
        </View>
      </View>
      <Text style={styles.shared}>{crew.shared}</Text>
      <View style={styles.cardFoot}>
        <Avatars items={crew.avatars} more={`+${crew.size - 3}`} size={28} ring={nw.color.surface} />
        <Text style={styles.reqMeta}>{crew.requested}</Text>
      </View>
    </View>
  );
}

/** Request button — ember when available, dimmed "Requested" once tapped. */
function JoinButton({ requested, onRequest }: { requested: boolean; onRequest: () => void }) {
  if (requested) {
    return (
      <View style={[styles.joinBtn, styles.joinBtnDone]}>
        <Feather name="check" size={15} color={nw.color.sage} />
        <Text style={[styles.joinTxt, { color: nw.color.sage }]}>Requested</Text>
      </View>
    );
  }
  return (
    <Pressable
      style={styles.joinBtn}
      onPress={onRequest}
      accessibilityRole="button"
      accessibilityLabel="Request to join">
      <Feather name="user-plus" size={15} color={nw.color.emberInk} />
      <Text style={[styles.joinTxt, { color: nw.color.emberInk }]}>Request to join</Text>
    </Pressable>
  );
}

export default function Explore() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const { requested: requestedIds, request } = useJoinRequests();
  const reduced = useReducedMotion();

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (name: string, shared: string, category: string) => {
      const okCat = cat === 'All' || category === cat;
      const okQuery = !q || name.toLowerCase().includes(q) || shared.toLowerCase().includes(q);
      return okCat && okQuery;
    };
  }, [query, cat]);

  // Requested section = in-session requests (from POOL) + the pre-seeded requests.
  const requestedFromPool = POOL.filter((c) => requestedIds.includes(c.id) && matches(c.name, c.shared, c.cat)).map(
    (c) => ({ name: c.name, shared: c.shared, size: c.size, avatars: c.avatars, requested: 'Requested just now' }),
  );
  const requestedSeed = SEED_REQUESTED.filter((c) => matches(c.name, c.shared, c.cat));
  const requestedItems = [...requestedFromPool, ...requestedSeed];

  // Discovery excludes anything already requested.
  const available = POOL.filter((c) => !requestedIds.includes(c.id) && matches(c.name, c.shared, c.cat));
  const recommended = available.filter((c) => c.match >= 85);
  const rest = available.filter((c) => c.match < 85);

  const nothing = requestedItems.length === 0 && recommended.length === 0 && rest.length === 0;

  const openCrew = () => router.push('/public-crew-profile');
  const onRequest = (id: string) => {
    if (!reduced) LayoutAnimation.configureNext(LayoutAnimation.create(260, 'easeInEaseOut', 'opacity'));
    hapticTap();
    request(id);
  };

  return (
    <WarmScreen>
      <WarmHeader title="Explore" subtitle="Public crews in Toronto you'd vibe with." />

      {/* search + filters (pinned above the feed) */}
      <View style={styles.controls}>
        <View style={styles.search}>
          <Feather name="search" size={17} color={nw.color.sage} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search crews or interests…"
            placeholderTextColor={nw.color.sage}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Feather name="x" size={16} color={nw.color.sage} />
            </Pressable>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {CATEGORIES.map((c) => {
            const on = cat === c;
            return (
              <Pressable key={c} style={[styles.chip, on && styles.chipOn]} onPress={() => setCat(c)}>
                <Text style={[styles.chipTxt, on && styles.chipTxtOn]}>{c}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.feed}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {nothing ? (
          <View style={styles.empty}>
            <Feather name="search" size={18} color={nw.color.sage} />
            <Text style={styles.emptyTxt}>No crews match that yet.</Text>
          </View>
        ) : (
          <>
            {requestedItems.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>REQUESTED TO JOIN</Text>
                <View style={{ gap: 12 }}>
                  {requestedItems.map((c) => (
                    <RequestedCard key={c.name} crew={c} />
                  ))}
                </View>
              </>
            )}

            {recommended.length > 0 && (
              <>
                <Text style={[styles.sectionLabel, { marginTop: requestedItems.length ? 26 : 0 }]}>
                  RECOMMENDED FOR YOU
                </Text>
                <View style={{ gap: 12 }}>
                  {recommended.map((c) => (
                    <CrewCard
                      key={c.id}
                      crew={c}
                      requested={requestedIds.includes(c.id)}
                      onOpen={openCrew}
                      onRequest={() => onRequest(c.id)}
                    />
                  ))}
                </View>
              </>
            )}

            {rest.length > 0 && (
              <>
                <Text style={[styles.sectionLabel, { marginTop: recommended.length || requestedItems.length ? 26 : 0 }]}>
                  MORE IN TORONTO
                </Text>
                <View style={{ gap: 12 }}>
                  {rest.map((c) => (
                    <CrewCard
                      key={c.id}
                      crew={c}
                      requested={requestedIds.includes(c.id)}
                      onOpen={openCrew}
                      onRequest={() => onRequest(c.id)}
                    />
                  ))}
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>
    </WarmScreen>
  );
}

const styles = StyleSheet.create({
  controls: { paddingHorizontal: 20, paddingBottom: 6 },

  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderRadius: nw.radius.pill,
    paddingHorizontal: 16,
    height: 46,
  },
  searchInput: { flex: 1, fontFamily: nw.font.body, fontSize: 14.5, color: nw.color.cream, paddingVertical: 0 },

  chips: { gap: 8, paddingTop: 12, paddingRight: 20 },
  chip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: nw.radius.pill,
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: nw.color.glow, borderColor: 'rgba(226,105,62,0.4)' },
  chipTxt: { fontFamily: nw.font.bodyMed, fontSize: 13, color: nw.color.sage },
  chipTxtOn: { fontFamily: nw.font.bodyBold, color: nw.color.ember },

  feed: { padding: 20, paddingTop: 14, paddingBottom: 40 },
  sectionLabel: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 1.4, color: nw.color.sage, marginBottom: 12 },

  card: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 18,
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  crewName: { fontFamily: nw.font.serifMid, fontSize: 18, color: nw.color.cream, flex: 1, marginRight: 12 },
  matchChip: { backgroundColor: nw.color.glow, borderRadius: nw.radius.pill, paddingHorizontal: 11, height: 26, alignItems: 'center', justifyContent: 'center' },
  matchTxt: { fontFamily: nw.font.bodyBold, fontSize: 12, color: nw.color.ember },
  reqPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: nw.color.surfaceAlt,
    borderRadius: nw.radius.pill,
    paddingHorizontal: 11,
    height: 26,
  },
  reqPillTxt: { fontFamily: nw.font.bodyBold, fontSize: 11.5, color: nw.color.sage },
  reqMeta: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.sage },
  shared: { fontFamily: nw.font.body, fontSize: 13, color: nw.color.creamDim, marginTop: 8 },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  members: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.sage },

  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 12,
    backgroundColor: nw.color.ember,
    marginTop: 16,
  },
  joinBtnDone: { backgroundColor: nw.color.surfaceAlt },
  joinTxt: { fontFamily: nw.font.bodyBold, fontSize: 14 },

  empty: { alignItems: 'center', gap: 10, paddingTop: 60 },
  emptyTxt: { fontFamily: nw.font.body, fontSize: 14, color: nw.color.sage },
});
