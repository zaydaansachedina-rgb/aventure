/**
 * 2 · Spotlight — cinematic, full-bleed. The live quest is a floor-to-ceiling
 * "scene": a warm gradient with an ember sun low on the horizon, a dark scrim at
 * the foot, and all the quest content floating over the bottom third like a movie
 * poster's lower bar. Other crews ride below as a horizontal carousel of cards.
 *
 * Web→RN: the cinematic backdrop is two stacked expo-linear-gradients (warm wash
 * + bottom scrim) with an EmberGlow "sun"; the carousel is a horizontal ScrollView.
 */
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LAB } from './content';
import { EmberGlow, LabAvatars, LabTabBar } from './parts';
import { nw } from './theme';

export default function Layout02Spotlight() {
  return (
    <View style={styles.root}>
      {/* Cinematic hero */}
      <View style={styles.scene}>
        <LinearGradient
          colors={['#1A2118', nw.color.emberDeep, nw.color.ember]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <EmberGlow size={300} intensity={1.5} style={{ position: 'absolute', bottom: 40, right: -40 }} />
        {/* bottom scrim so text stays legible */}
        <LinearGradient
          colors={['transparent', 'rgba(8,12,9,0.2)', nw.color.base]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.sceneTop}>
          <Text style={styles.wordmark}>AVENTURE</Text>
          <View style={styles.liveChip}>
            <View style={styles.liveDot} />
            <Text style={styles.liveTxt}>LIVE</Text>
          </View>
        </View>

        <View style={styles.sceneFoot}>
          <Text style={styles.greet}>{LAB.greeting.hello}</Text>
          <Text style={styles.kicker}>
            {LAB.live.place.toUpperCase()} · {LAB.live.when.toUpperCase()}
          </Text>
          <Text style={styles.title}>{LAB.live.title}</Text>

          <View style={styles.footRow}>
            <LabAvatars items={LAB.live.avatars} more={LAB.live.more} ring={nw.color.base} />
            <Pressable style={styles.cta}>
              <Text style={styles.ctaTxt}>{LAB.live.cta}</Text>
              <Feather name="arrow-right" size={16} color={nw.color.emberInk} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Other crews — horizontal carousel */}
      <Text style={styles.sectionLabel}>YOUR OTHER CREWS</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carousel}>
        {LAB.crews.map((c) => {
          const waiting = c.status === 'waiting';
          return (
            <View key={c.name} style={styles.card}>
              <View style={[styles.cardChip, { backgroundColor: waiting ? 'rgba(232,150,90,0.14)' : 'rgba(159,179,154,0.12)' }]}>
                <Text style={{ color: waiting ? nw.color.ember : nw.color.sage, fontFamily: nw.font.bodyMed, fontSize: 11 }}>
                  {c.chip}
                </Text>
              </View>
              <View style={{ flex: 1 }} />
              <Text style={styles.cardName}>{c.name}</Text>
              <Text style={styles.cardDetail}>{c.detail}</Text>
            </View>
          );
        })}
      </ScrollView>

      <LabTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  scene: { height: '62%', overflow: 'hidden', justifyContent: 'space-between' },
  sceneTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 36,
  },
  wordmark: { fontFamily: nw.font.bodyBlack, fontSize: 14, letterSpacing: 3, color: nw.color.cream },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(8,12,9,0.4)',
    paddingHorizontal: 11,
    height: 26,
    borderRadius: nw.radius.pill,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: nw.color.cream, marginRight: 6 },
  liveTxt: { fontFamily: nw.font.bodyBold, fontSize: 10.5, letterSpacing: 1.4, color: nw.color.cream },

  sceneFoot: { paddingHorizontal: 22, paddingBottom: 26 },
  greet: { fontFamily: nw.font.body, fontSize: 14, color: nw.color.creamDim, marginBottom: 10 },
  kicker: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 1.8, color: nw.color.ember },
  title: { fontFamily: nw.font.serif, fontSize: 40, lineHeight: 43, color: nw.color.cream, marginTop: 8, maxWidth: '92%' },
  footRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: nw.color.ember,
    paddingHorizontal: 18,
    height: 46,
    borderRadius: 14,
  },
  ctaTxt: { fontFamily: nw.font.bodyBold, fontSize: 14.5, color: nw.color.emberInk },

  sectionLabel: {
    fontFamily: nw.font.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: nw.color.sage,
    paddingHorizontal: 22,
    marginTop: 22,
    marginBottom: 12,
  },
  carousel: { paddingHorizontal: 22, gap: 12, paddingBottom: 4 },
  card: {
    width: 180,
    height: 128,
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 16,
  },
  cardChip: { alignSelf: 'flex-start', paddingHorizontal: 10, height: 24, borderRadius: nw.radius.pill, alignItems: 'center', justifyContent: 'center' },
  cardName: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.cream },
  cardDetail: { fontFamily: nw.font.body, fontSize: 12, color: nw.color.creamDim, marginTop: 3 },
});
