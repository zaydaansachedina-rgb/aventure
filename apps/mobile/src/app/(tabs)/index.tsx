import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppHeader, AvatarRow, Button, Pill, Screen, SectionLabel, Txt } from '@/components/ui';
import { Fonts, palette, radius, type } from '@/constants/theme';

export default function CrewHub() {
  const router = useRouter();
  return (
    <Screen>
      <AppHeader wordmark bell />
      <View style={{ flex: 1 }}>
        <Screen scroll contentStyle={{ padding: 20, paddingBottom: 40 }}>
          {/* greeting */}
          <Txt variant="section">Good evening, Zaydaan.</Txt>
          <Txt variant="secondary" color={palette.muted} style={{ marginTop: 4, marginBottom: 18 }}>
            Here&apos;s where your crews are at.
          </Txt>

          {/* HERO */}
          <View style={styles.hero}>
            <View style={styles.heroLabel}>
              <View style={styles.badgeLive}>
                <View style={styles.ledWhite} />
                <Txt variant="caption" color={palette.white} style={{ fontFamily: Fonts.bodyBold }}>
                  QUEST LIVE
                </Txt>
              </View>
              <Txt variant="label" color={palette.muted}>
                The Usual Suspects
              </Txt>
            </View>

            <Txt variant="display" style={{ fontSize: 27, lineHeight: 31, marginTop: 14 }}>
              Speakeasy & Late-Night Eats
            </Txt>
            <Txt variant="secondary" color={palette.muted} style={{ marginTop: 4 }}>
              Distillery District · tonight
            </Txt>

            <View style={{ marginTop: 18 }}>
              <AvatarRow
                size={36}
                more="+2"
                members={[
                  { initials: 'ZM', color: palette.avA, ring: 'active' },
                  { initials: 'KA', color: palette.avB, ring: 'active' },
                  { initials: 'JP', color: palette.avC, ring: 'active' },
                  { initials: 'RS', color: palette.avD, ring: 'active' },
                ]}
              />
            </View>

            <View style={styles.progress}>
              <View style={styles.progressFill} />
            </View>
            <View style={styles.progRow}>
              <Txt variant="caption" color={palette.muted}>Stop 2 of 4</Txt>
              <Txt variant="caption" color={palette.muted}>Next: Cocktail crawl</Txt>
            </View>

            <Button
              label="Open quest"
              icon="play"
              variant="secondary"
              height={50}
              style={{ marginTop: 18 }}
              onPress={() => router.push('/quest-command')}
            />
          </View>

          <SectionLabel>Your other crews</SectionLabel>

          <MiniCrew
            members={[
              { initials: '✓', color: palette.success, ring: 'paid' },
              { initials: 'MA', color: palette.avGrey, ring: 'idle' },
              { initials: 'TO', color: palette.avGrey, ring: 'idle' },
            ]}
            name="Frosh Week Forever"
            sub="3 of 5 paid · 19h left"
            pill={<Pill kind="waiting" label="Waiting" />}
            onPress={() => router.push('/crew-profile')}
          />
          <MiniCrew
            members={[
              { initials: 'EC', color: palette.avC, ring: 'idle' },
              { initials: 'NV', color: palette.avA, ring: 'idle' },
              { initials: 'HK', color: palette.avB, ring: 'idle' },
            ]}
            name="Sunday Run Club"
            sub="Last quest 3 days ago"
            pill={<Pill kind="none" label="No quest" />}
            onPress={() => router.push('/crew-profile')}
          />
        </Screen>

        {/* FAB */}
        <Pressable style={styles.fab} onPress={() => router.push('/quest-initiated')}>
          <Feather name="star" size={24} color={palette.ink} />
        </Pressable>
      </View>
    </Screen>
  );
}

function MiniCrew({
  members,
  name,
  sub,
  pill,
  onPress,
}: {
  members: { initials: string; color: string; ring: 'active' | 'idle' | 'paid' }[];
  name: string;
  sub: string;
  pill: React.ReactNode;
  onPress?: () => void;
}) {
  return (
    <Pressable style={styles.mini} onPress={onPress}>
      <AvatarRow size={30} members={members} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Txt variant="crew" style={{ fontSize: 15 }}>{name}</Txt>
        <Txt variant="caption" color={palette.muted} style={{ marginTop: 2 }}>{sub}</Txt>
      </View>
      {pill}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: palette.card,
    borderWidth: 0.5,
    borderColor: palette.divider,
    borderRadius: 20,
    padding: 20,
    marginBottom: 22,
    shadowColor: palette.ink,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  heroLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badgeLive: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.success,
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  ledWhite: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.white, marginRight: 6 },
  progress: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: palette.divider,
    marginTop: 18,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', width: '48%', borderRadius: radius.pill, backgroundColor: palette.success },
  progRow: { flexDirection: 'row', justifyContent: 'space-between' },
  mini: {
    backgroundColor: palette.card,
    borderWidth: 0.5,
    borderColor: palette.divider,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: palette.primary,
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
