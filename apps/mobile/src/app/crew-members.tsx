/**
 * Crew members — a dedicated, read-only list of everyone in a crew, opened by
 * tapping the avatar cluster (including the "+N" overflow) on the crew page. Shows
 * each member's avatar, name, and a Crew Leader badge. Management lives in Crew
 * settings, not here. Presented as a slide-up sheet (see root _layout).
 *
 * The list itself is a real Supabase query (fetchCrewMembers, data/crews.ts) —
 * the crew's name/capacity above it is still local mock data (crews aren't
 * wired yet). Loading/error/empty are real states, not just the happy path:
 * an empty result is ambiguous between "this crew genuinely has 0 other rows
 * visible" and "you're not a member so RLS returned nothing" — worth knowing
 * given RLS is what actually gates this, not app-level logic.
 */
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatars } from '@/components/home/parts';
import { crewById, fetchCrewMembers, hasRealBackingData, type CrewMemberWithProfile } from '@/data/crews';
import { nw } from '@/theme/natureWarm';

function initialsFor(firstName: string | null, lastInitial: string | null): string {
  const first = firstName?.[0] ?? '?';
  return lastInitial ? `${first}${lastInitial}` : first;
}

function nameFor(firstName: string | null, lastInitial: string | null): string {
  if (!firstName) return 'Unnamed';
  return lastInitial ? `${firstName} ${lastInitial}` : firstName;
}

// Discriminated union rather than a bag of nullable fields — an error whose
// message happens to be an empty string, or a members array that's merely
// still loading, must never be confusable with each other or with "no error."
type LoadState =
  | { status: 'loading' }
  | { status: 'not-found' } // route param matched no real crew (crewById's ?? fallback kicked in)
  | { status: 'mock-only' } // a real crew, but this one has no real backing row yet
  | { status: 'error'; message: string }
  | { status: 'ok'; members: CrewMemberWithProfile[] };

export default function CrewMembers() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { crew: crewId } = useLocalSearchParams<{ crew?: string }>();
  const crew = crewById(crewId);
  // crewById falls back to CREWS[0] for any unmatched id — detect that
  // substitution here so a bad/stale route param renders "not found" instead
  // of silently showing a different, real crew's real member data.
  const paramMismatched = crewId !== undefined && crewId !== crew.id;

  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    if (paramMismatched) {
      setState({ status: 'not-found' });
      return;
    }
    if (!hasRealBackingData(crew.id)) {
      setState({ status: 'mock-only' });
      return;
    }
    let cancelled = false;
    setState({ status: 'loading' });
    fetchCrewMembers(crew.id)
      .then((rows) => {
        if (!cancelled) setState({ status: 'ok', members: rows });
      })
      .catch((err) => {
        // Log the real error for debugging; never show raw backend/Postgres
        // text to the user (error codes, column names, RLS-adjacent wording).
        console.error('fetchCrewMembers failed', err);
        if (!cancelled) setState({ status: 'error', message: 'Could not load crew members. Try again in a moment.' });
      });
    return () => {
      cancelled = true;
    };
  }, [crew.id, paramMismatched]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Feather name="chevron-down" size={24} color={nw.color.cream} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>{crew.name}</Text>
          <Text style={styles.sub}>
            {state.status === 'ok' ? `${state.members.length} of ${crew.capacity} members` : `up to ${crew.capacity} members`}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {state.status === 'loading' && (
          <View style={styles.state}>
            <ActivityIndicator color={nw.color.sage} />
            <Text style={styles.stateText}>Loading crew…</Text>
          </View>
        )}

        {state.status === 'not-found' && (
          <View style={styles.state}>
            <Feather name="alert-circle" size={20} color={nw.color.ember} />
            <Text style={styles.stateText}>Crew not found.</Text>
          </View>
        )}

        {state.status === 'mock-only' && (
          <View style={styles.state}>
            <Text style={styles.stateText}>This crew isn't connected to real data yet.</Text>
          </View>
        )}

        {state.status === 'error' && (
          <View style={styles.state}>
            <Feather name="alert-circle" size={20} color={nw.color.ember} />
            <Text style={styles.stateText}>{state.message}</Text>
          </View>
        )}

        {state.status === 'ok' && state.members.length === 0 && (
          <View style={styles.state}>
            <Text style={styles.stateText}>No members to show — either this crew is empty, or you're not signed in as one of its members.</Text>
          </View>
        )}

        {state.status === 'ok' && state.members.length > 0 && (
          <View style={styles.card}>
            {state.members.map((m, i) => (
              <View key={m.id} style={[styles.row, i > 0 && styles.divider]}>
                <Avatars items={[initialsFor(m.profile.firstName, m.profile.lastInitial)]} size={38} ring={nw.color.surface} />
                <Text style={styles.name}>{nameFor(m.profile.firstName, m.profile.lastInitial)}</Text>
                {m.role === 'leader' && (
                  <View style={styles.leaderBadge}>
                    <Text style={styles.leaderTxt}>Crew Leader</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: nw.color.line,
  },
  back: { width: 24, alignItems: 'flex-start' },
  title: { fontFamily: nw.font.serifMid, fontSize: 17, color: nw.color.cream },
  sub: { fontFamily: nw.font.body, fontSize: 12, color: nw.color.sage, marginTop: 1 },

  content: { padding: 20, paddingBottom: 40 },
  state: { alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 40, paddingHorizontal: 24 },
  stateText: { fontFamily: nw.font.body, fontSize: 13, color: nw.color.sage, textAlign: 'center' },
  card: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    paddingHorizontal: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: nw.color.line },
  name: { flex: 1, marginLeft: 12, fontFamily: nw.font.bodyMed, fontSize: 15, color: nw.color.cream },
  leaderBadge: {
    backgroundColor: 'rgba(232,85,127,0.14)',
    borderRadius: nw.radius.pill,
    paddingHorizontal: 10,
    height: 24,
    justifyContent: 'center',
  },
  leaderTxt: { fontFamily: nw.font.bodyMed, fontSize: 11, color: nw.color.ember },
});
