/**
 * Home · STATE B — No quest live. Reads as a calm control panel that's *inviting*,
 * not empty: a stat strip, a warm "Start a quest" invitation hero, any pending
 * quests as a rail, then the crews. Based on layout-lab #7 · Dashboard.
 */
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CrewList } from '@/components/home/CrewList';
import { HOME, greeting } from '@/components/home/content';
import { EmberGlow, Greeting } from '@/components/home/parts';
import { YourQuestsRail } from '@/components/home/QuestBits';
import { MY_QUESTS } from '@/data/quests';
import { nw } from '@/theme/natureWarm';

function Stat({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statVal, accent && { color: nw.color.ember }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function HomeIdle() {
  const router = useRouter();
  const { stats } = HOME;
  const pending = MY_QUESTS.filter((q) => q.status === 'pending');

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.pad}>
        <Greeting hello={greeting(HOME.name)} sub={`You're in ${HOME.crewCount} crews · nothing live right now`} />

        {/* stat strip */}
        <View style={styles.statStrip}>
          <Stat value={stats.crews} label="crews" />
          <View style={styles.statDiv} />
          <Stat value={stats.live} label="quests live" />
          <View style={styles.statDiv} />
          <Stat value={stats.next} label={stats.nextLabel} accent />
        </View>

        {/* invitation hero */}
        <View style={styles.hero}>
          <LinearGradient
            colors={['#FFFFFF', '#FCEEE2', nw.color.base]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <EmberGlow size={300} intensity={1.4} style={{ position: 'absolute', top: -90, right: -80 }} />

          <View style={styles.sparkRow}>
            <View style={styles.sparkDot}>
              <Feather name="star" size={13} color={nw.color.emberInk} />
            </View>
            <Text style={styles.sparkTxt}>TONIGHT&apos;S WIDE OPEN</Text>
          </View>

          <Text style={styles.heroTitle}>Start something{'\n'}for the crew.</Text>
          <Text style={styles.heroBody}>
            Pick a crew and let Aventure plan the whole night. You just show up.
          </Text>

          <Pressable style={styles.cta} onPress={() => router.push('/quest-initiated')}>
            <Feather name="star" size={17} color={nw.color.emberInk} />
            <Text style={styles.ctaTxt}>Start a quest</Text>
          </Pressable>
        </View>
      </View>

      {/* pending quests awaiting payment */}
      <YourQuestsRail quests={pending} />

      <View style={[styles.pad, { marginTop: 28 }]}>
        <CrewList />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 12, paddingBottom: 24 },
  pad: { paddingHorizontal: 20 },

  statStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    paddingVertical: 16,
    marginTop: 22,
  },
  stat: { flex: 1, alignItems: 'center' },
  statVal: { fontFamily: nw.font.serif, fontSize: 26, color: nw.color.cream },
  statLabel: { fontFamily: nw.font.body, fontSize: 11, color: nw.color.sage, marginTop: 2 },
  statDiv: { width: StyleSheet.hairlineWidth, height: 34, backgroundColor: nw.color.line },

  hero: {
    marginTop: 14,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(232,150,90,0.25)',
    padding: 22,
    overflow: 'hidden',
    shadowColor: nw.color.ember,
    shadowOpacity: 0.16,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
  },
  sparkRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  sparkDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: nw.color.ember,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  sparkTxt: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 1.6, color: nw.color.ember },
  heroTitle: { fontFamily: nw.font.serif, fontSize: 30, lineHeight: 35, color: nw.color.cream },
  heroBody: { fontFamily: nw.font.body, fontSize: 14.5, lineHeight: 21, color: nw.color.creamDim, marginTop: 10, maxWidth: '94%' },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: nw.color.ember,
    height: 52,
    borderRadius: 14,
    marginTop: 22,
  },
  ctaTxt: { fontFamily: nw.font.bodyBold, fontSize: 15.5, color: nw.color.emberInk },
});
