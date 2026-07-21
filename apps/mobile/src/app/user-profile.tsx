import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppHeader, Card, Screen, SectionLabel, Txt } from '@/components/ui';
import { Fonts, palette, radius } from '@/constants/theme';

const USER = { name: 'Zaydaan', age: 22, city: 'Toronto', initial: 'Z' };

const STATS = [
  ['12', 'Quests'],
  ['3', 'Crews'],
  ['48', 'Memories'],
] as const;

// Personality survey answers (Phase 2) — surfaced read-only on the profile.
const SURVEY: { q: string; a: string }[] = [
  { q: 'Ideal Friday night', a: 'Out with the crew, somewhere new' },
  { q: 'Spending style', a: 'Save it up for the big nights' },
  { q: 'Group role', a: 'The hype person' },
  { q: 'Adventure appetite', a: 'Try anything once' },
];

const HISTORY: { quest: string; date: string; rating: number }[] = [
  { quest: 'Sunset Kayak & Tacos', date: 'May 24', rating: 5 },
  { quest: 'Vintage Arcade Crawl', date: 'May 11', rating: 4 },
  { quest: 'Ramen & Records', date: 'Apr 28', rating: 5 },
];

const BUCKET: { text: string; done: boolean }[] = [
  { text: 'Omakase tasting menu', done: true },
  { text: 'Skydiving', done: false },
  { text: 'Weekend in Montreal', done: false },
];

const SETTINGS: { icon: keyof typeof Feather.glyphMap; label: string }[] = [
  { icon: 'edit-2', label: 'Edit profile' },
  { icon: 'bell', label: 'Notifications' },
  { icon: 'lock', label: 'Privacy & data' },
  { icon: 'credit-card', label: 'Payment methods' },
];

export default function UserProfile() {
  const router = useRouter();
  return (
    <Screen scroll contentStyle={{ paddingBottom: 40 }}>
      <AppHeader wordmark={false} title="Profile" back />
      <View style={{ padding: 24 }}>
        {/* Identity */}
        <View style={{ alignItems: 'center' }}>
          <View style={styles.avatar}>
            <Txt style={{ fontFamily: Fonts.bodyBold, fontSize: 34, color: palette.white }}>
              {USER.initial}
            </Txt>
          </View>
          <Txt variant="section" style={{ marginTop: 14 }}>
            {USER.name}
          </Txt>
          <Txt variant="secondary" color={palette.muted} style={{ marginTop: 2 }}>
            {USER.age} · {USER.city}
          </Txt>
        </View>

        {/* Stats */}
        <Card style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 20 }}>
          {STATS.map(([n, l]) => (
            <View key={l} style={{ alignItems: 'center' }}>
              <Txt variant="section" color={palette.secondary}>
                {n}
              </Txt>
              <Txt variant="label" color={palette.muted} style={{ marginTop: 2 }}>
                {l}
              </Txt>
            </View>
          ))}
        </Card>

        {/* Personality answers */}
        <View style={{ marginTop: 28 }}>
          <SectionLabel>Personality answers</SectionLabel>
        </View>
        <Card style={{ padding: 0 }}>
          {SURVEY.map((s, i) => (
            <View key={s.q} style={[styles.surveyRow, i > 0 && styles.divider]}>
              <Txt variant="caption" color={palette.muted}>
                {s.q}
              </Txt>
              <Txt variant="body" style={{ fontSize: 15, marginTop: 3 }}>
                {s.a}
              </Txt>
            </View>
          ))}
        </Card>

        {/* Quest history */}
        <View style={{ marginTop: 28 }}>
          <SectionLabel>Quest history</SectionLabel>
        </View>
        <Card style={{ padding: 0 }}>
          {HISTORY.map((h, i) => (
            <View key={h.quest} style={[styles.histRow, i > 0 && styles.divider]}>
              <View style={{ flex: 1 }}>
                <Txt variant="crew" style={{ fontSize: 15 }}>
                  {h.quest}
                </Txt>
                <Txt variant="caption" color={palette.muted} style={{ marginTop: 2 }}>
                  {h.date}
                </Txt>
              </View>
              <View style={{ flexDirection: 'row', gap: 2 }}>
                {Array.from({ length: h.rating }).map((_, j) => (
                  <Feather key={j} name="star" size={12} color={palette.primary} />
                ))}
              </View>
            </View>
          ))}
        </Card>

        {/* Personal bucket list */}
        <View style={{ marginTop: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <SectionLabel>My bucket list</SectionLabel>
          <Pressable
            hitSlop={10}
            onPress={() => router.push('/bucket-lists')}
            style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Feather name="plus" size={14} color={palette.primary} />
            <Txt variant="caption" color={palette.primary} style={{ marginLeft: 4 }}>
              Add
            </Txt>
          </Pressable>
        </View>
        <Card style={{ padding: 0 }}>
          {BUCKET.map((b, i) => (
            <View key={b.text} style={[styles.bucketRow, i > 0 && styles.divider]}>
              <View
                style={[
                  styles.check,
                  { backgroundColor: b.done ? palette.success : 'transparent', borderColor: b.done ? palette.success : palette.divider },
                ]}>
                {b.done && <Feather name="check" size={12} color={palette.white} />}
              </View>
              <Txt
                variant="body"
                color={b.done ? palette.muted : palette.ink}
                style={{ fontSize: 15, textDecorationLine: b.done ? 'line-through' : 'none' }}>
                {b.text}
              </Txt>
            </View>
          ))}
        </Card>

        {/* Account settings */}
        <View style={{ marginTop: 28 }}>
          <SectionLabel>Settings</SectionLabel>
        </View>
        <Card style={{ padding: 0 }}>
          {SETTINGS.map((s, i) => (
            <Pressable
              key={s.label}
              style={[styles.settingRow, i > 0 && styles.divider]}
              onPress={() => {
                // TODO: route to dedicated settings sub-screens when built.
              }}>
              <Feather name={s.icon} size={18} color={palette.secondary} style={{ marginRight: 14 }} />
              <Txt variant="body" style={{ flex: 1, fontSize: 15 }}>
                {s.label}
              </Txt>
              <Feather name="chevron-right" size={18} color={palette.muted} />
            </Pressable>
          ))}
        </Card>

        <Pressable
          style={styles.signOut}
          onPress={() => router.replace('/auth')}>
          <Feather name="log-out" size={17} color={palette.primary} style={{ marginRight: 8 }} />
          <Txt variant="button" color={palette.primary}>
            Sign out
          </Txt>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: palette.avA,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surveyRow: { paddingHorizontal: 16, paddingVertical: 14 },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  bucketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  divider: { borderTopWidth: 0.5, borderTopColor: palette.divider },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: palette.divider,
  },
});
