/**
 * 1 · Classic Stack (refined) — the current structure done beautifully.
 * Greeting → hero live-quest card → "your other crews" list. Premium warm
 * treatment, tight spacing rhythm, clear hierarchy. The safe baseline, elevated.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LAB } from './content';
import { EmberGlow, LabAvatars, LabTabBar } from './parts';
import { nw } from './theme';

function CrewRow({ name, chip, detail, waiting }: { name: string; chip: string; detail: string; waiting: boolean }) {
  return (
    <View style={styles.crewRow}>
      <View style={styles.crewDot}>
        <View
          style={{
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: waiting ? nw.color.ember : nw.color.sage,
          }}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.crewName}>{name}</Text>
        <Text style={styles.crewDetail}>{detail}</Text>
      </View>
      <View style={[styles.chip, { backgroundColor: waiting ? 'rgba(232,150,90,0.14)' : 'rgba(159,179,154,0.12)' }]}>
        <Text style={{ color: waiting ? nw.color.ember : nw.color.sage, fontFamily: nw.font.bodyMed, fontSize: 11.5 }}>
          {chip}
        </Text>
      </View>
    </View>
  );
}

export default function Layout01ClassicStack() {
  return (
    <View style={styles.root}>
      <View style={styles.body}>
        {/* Greeting */}
        <Text style={styles.hello}>{LAB.greeting.hello}</Text>
        <Text style={styles.sub}>{LAB.greeting.sub}</Text>

        {/* Hero live-quest card */}
        <View style={styles.hero}>
          <EmberGlow size={260} intensity={1.1} style={{ position: 'absolute', top: -90, right: -70 }} />
          <View style={styles.liveChip}>
            <View style={styles.liveDot} />
            <Text style={styles.liveTxt}>LIVE NOW</Text>
          </View>
          <Text style={styles.heroTitle}>{LAB.live.title}</Text>
          <Text style={styles.heroMeta}>
            {LAB.live.place} · {LAB.live.when}
          </Text>
          <Text style={styles.heroStep}>{LAB.live.step}</Text>

          <View style={styles.heroFooter}>
            <LabAvatars items={LAB.live.avatars} more={LAB.live.more} />
            <Pressable style={styles.cta}>
              <Text style={styles.ctaTxt}>{LAB.live.cta}</Text>
              <Feather name="arrow-right" size={16} color={nw.color.emberInk} />
            </Pressable>
          </View>
        </View>

        {/* Other crews */}
        <Text style={styles.sectionLabel}>YOUR OTHER CREWS</Text>
        <View style={styles.crewList}>
          {LAB.crews.map((c) => (
            <CrewRow key={c.name} name={c.name} chip={c.chip} detail={c.detail} waiting={c.status === 'waiting'} />
          ))}
        </View>

        <View style={{ flex: 1 }} />
      </View>
      <LabTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  body: { flex: 1, paddingHorizontal: 22, paddingTop: 34 },
  hello: { fontFamily: nw.font.serif, fontSize: 27, lineHeight: 33, color: nw.color.cream },
  sub: { fontFamily: nw.font.body, fontSize: 14, color: nw.color.sage, marginTop: 6 },

  hero: {
    marginTop: 22,
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(232,150,90,0.25)',
    padding: 20,
    overflow: 'hidden',
    shadowColor: nw.color.ember,
    shadowOpacity: 0.18,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
  },
  liveChip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: 14 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: nw.color.ember, marginRight: 7 },
  liveTxt: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 1.4, color: nw.color.ember },
  heroTitle: { fontFamily: nw.font.serif, fontSize: 25, lineHeight: 30, color: nw.color.cream, maxWidth: '88%' },
  heroMeta: { fontFamily: nw.font.body, fontSize: 14, color: nw.color.creamDim, marginTop: 8 },
  heroStep: { fontFamily: nw.font.bodyMed, fontSize: 13, color: nw.color.ember, marginTop: 4 },
  heroFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: nw.color.ember,
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 14,
  },
  ctaTxt: { fontFamily: nw.font.bodyBold, fontSize: 14.5, color: nw.color.emberInk },

  sectionLabel: {
    fontFamily: nw.font.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: nw.color.sage,
    marginTop: 30,
    marginBottom: 12,
  },
  crewList: { gap: 10 },
  crewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
  },
  crewDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: nw.color.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  crewName: { fontFamily: nw.font.bodyBold, fontSize: 15.5, color: nw.color.cream },
  crewDetail: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.creamDim, marginTop: 3 },
  chip: { paddingHorizontal: 11, height: 26, borderRadius: nw.radius.pill, alignItems: 'center', justifyContent: 'center' },
});
