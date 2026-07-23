/**
 * Profile — Nature × Warm. Glowing serif avatar, stat row with amber icons, warm
 * menu rows, and a small "Your vibe" trait strip (from survey answers) to fill the
 * lower space. Restrained — elevated, not cluttered.
 */
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EmberGlow } from '@/components/home/parts';
import { WarmHeader, WarmScreen } from '@/components/warm';
import { nw } from '@/theme/natureWarm';

type Icon = keyof typeof Feather.glyphMap;

// Each stat routes to its matching destination — Quests → Quests tab, Crews →
// Crews tab, Memories → the memories/quest-history list. Zero counts still land on
// the destination's own empty state, never nowhere.
const STATS: { icon: Icon; n: string; label: string; route: string }[] = [
  { icon: 'compass', n: '12', label: 'Quests', route: '/quests' },
  { icon: 'users', n: '3', label: 'Crews', route: '/crews' },
  { icon: 'heart', n: '48', label: 'Memories', route: '/quest-history' },
];

const ROWS: { icon: Icon; label: string; route: string }[] = [
  { icon: 'list', label: 'Personality answers', route: '/personality-answers' },
  { icon: 'clock', label: 'Quest history', route: '/quest-history' },
  { icon: 'bookmark', label: 'My bucket list', route: '/bucket-lists' },
  { icon: 'settings', label: 'Account settings', route: '/account-settings' },
];

// Top traits — from survey answers (hardcoded until survey data is wired).
const VIBE = ['Spontaneous', 'Foodie', 'Night owl', 'Explorer'];

export default function Profile() {
  const router = useRouter();
  return (
    <WarmScreen>
      <WarmHeader title="Profile" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* avatar with a soft warm glow haloed BEHIND it (glow renders first) */}
        <View style={styles.avatarWrap}>
          <View style={styles.avatarHalo}>
            <EmberGlow size={150} intensity={1.3} style={StyleSheet.absoluteFillObject} />
            <View style={styles.avatar}>
              <Text style={styles.avatarInitials}>Z</Text>
            </View>
          </View>
          <Text style={styles.name}>Zaydaan</Text>
          <Text style={styles.tagline}>22 · Toronto</Text>
        </View>

        {/* stats with tiny amber icons */}
        <View style={styles.statCard}>
          {STATS.map((s, i) => {
            const body = (
              <>
                <Feather name={s.icon} size={14} color={nw.color.ember} style={{ marginBottom: 6 }} />
                <Text style={styles.statNum}>{s.n}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </>
            );
            return s.route ? (
              <Pressable
                key={s.label}
                style={[styles.stat, i > 0 && styles.statBorder]}
                onPress={() => router.push(s.route as never)}>
                {body}
              </Pressable>
            ) : (
              <View key={s.label} style={[styles.stat, i > 0 && styles.statBorder]}>
                {body}
              </View>
            );
          })}
        </View>

        {/* your vibe — small trait chips */}
        <Text style={styles.sectionLabel}>YOUR VIBE</Text>
        <View style={styles.vibeRow}>
          {VIBE.map((v) => (
            <View key={v} style={styles.vibeChip}>
              <View style={styles.vibeDot} />
              <Text style={styles.vibeTxt}>{v}</Text>
            </View>
          ))}
        </View>

        {/* menu */}
        <View style={styles.menu}>
          {ROWS.map((r, i) => (
            <Pressable
              key={r.label}
              onPress={() => r.route && router.push(r.route as never)}
              style={({ pressed }) => [
                styles.row,
                i > 0 && styles.rowBorder,
                pressed && { backgroundColor: nw.color.surfaceAlt },
              ]}>
              <View style={styles.rowIcon}>
                <Feather name={r.icon} size={16} color={nw.color.ember} />
              </View>
              <Text style={styles.rowLabel}>{r.label}</Text>
              <Feather name="chevron-right" size={18} color={nw.color.sage} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </WarmScreen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingTop: 8, paddingBottom: 40 },

  avatarWrap: { alignItems: 'center', marginVertical: 10 },
  avatarHalo: { width: 92, height: 92, alignItems: 'center', justifyContent: 'center' },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: nw.color.surfaceAlt,
    borderWidth: 1.5,
    borderColor: 'rgba(232,85,127,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { fontFamily: nw.font.serif, fontSize: 38, color: nw.color.cream },
  name: { fontFamily: nw.font.serifMid, fontSize: 22, color: nw.color.cream, marginTop: 14 },
  tagline: { fontFamily: nw.font.body, fontSize: 13.5, color: nw.color.sage, marginTop: 3 },

  statCard: {
    flexDirection: 'row',
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    paddingVertical: 18,
    marginTop: 20,
  },
  stat: { flex: 1, alignItems: 'center' },
  statBorder: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: nw.color.line },
  statNum: { fontFamily: nw.font.serif, fontSize: 24, color: nw.color.cream },
  statLabel: { fontFamily: nw.font.body, fontSize: 11.5, color: nw.color.sage, marginTop: 2 },

  sectionLabel: {
    fontFamily: nw.font.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: nw.color.sage,
    marginTop: 26,
    marginBottom: 12,
  },
  vibeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  vibeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(232,85,127,0.10)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(232,85,127,0.28)',
    borderRadius: nw.radius.pill,
    paddingHorizontal: 13,
    height: 34,
  },
  vibeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: nw.color.ember, marginRight: 8 },
  vibeTxt: { fontFamily: nw.font.bodyMed, fontSize: 13, color: nw.color.cream },

  menu: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    marginTop: 24,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16 },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: nw.color.line },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(232,85,127,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  rowLabel: { flex: 1, fontFamily: nw.font.bodyMed, fontSize: 15, color: nw.color.cream },
});
