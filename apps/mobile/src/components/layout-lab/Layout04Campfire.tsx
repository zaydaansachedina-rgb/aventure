/**
 * 4 · Campfire (WILD) — the home screen as a feeling, not a dashboard. A full-bleed
 * night scene: a fire low in the frame (stacked ember glows over a warm floor
 * gradient), film-grain across the whole thing, and the quest written like a line
 * of poetry over the dark. Crews glow faintly at the base like distant embers.
 * Maximal, atmospheric — the emotional opposite of #1.
 *
 * Web→RN: radial firelight = EmberGlow stack; grain = LabNoise speck field tiled
 * over the scene; the warm floor is an expo-linear-gradient rising from the base.
 */
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LAB } from './content';
import { EmberGlow, LabAvatars, LabNoise, LabTabBar } from './parts';
import { nw } from './theme';

export default function Layout04Campfire() {
  return (
    <View style={styles.root}>
      {/* warm floor glow rising from the fire */}
      <LinearGradient
        colors={['transparent', 'rgba(201,118,63,0.18)', 'rgba(232,150,90,0.34)']}
        locations={[0.35, 0.75, 1]}
        style={StyleSheet.absoluteFill}
      />
      <EmberGlow size={460} intensity={1.7} style={{ position: 'absolute', bottom: -150, alignSelf: 'center' }} />
      <EmberGlow size={240} intensity={1.4} style={{ position: 'absolute', bottom: -40, alignSelf: 'center' }} />
      {/* grain over the whole scene */}
      <LabNoise density={220} opacity={0.55} seed={4} />

      <View style={styles.body}>
        <Text style={styles.brand}>AVENTURE</Text>

        <View style={{ flex: 1 }} />

        {/* poetic quest line */}
        <Text style={styles.eyebrow}>TONIGHT, THE FIRE&apos;S LIT FOR</Text>
        <Text style={styles.poem}>{LAB.live.title}</Text>
        <Text style={styles.place}>
          {LAB.live.place} · {LAB.live.when} · {LAB.live.step}
        </Text>

        <View style={styles.row}>
          <LabAvatars items={LAB.live.avatars} more={LAB.live.more} ring="#1A130C" />
          <Pressable style={styles.cta}>
            <Text style={styles.ctaTxt}>{LAB.live.cta}</Text>
            <Feather name="arrow-right" size={16} color={nw.color.emberInk} />
          </Pressable>
        </View>

        {/* distant embers — other crews, understated */}
        <View style={styles.embers}>
          {LAB.crews.map((c) => {
            const waiting = c.status === 'waiting';
            return (
              <View key={c.name} style={styles.emberRow}>
                <View style={[styles.spark, { backgroundColor: waiting ? nw.color.ember : nw.color.sage }]} />
                <Text style={styles.emberName}>{c.name}</Text>
                <Text style={[styles.emberChip, { color: waiting ? nw.color.ember : nw.color.sage }]}>{c.chip}</Text>
              </View>
            );
          })}
        </View>
      </View>
      <LabTabBar floating />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.baseDeep },
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 36, paddingBottom: 8 },
  brand: { fontFamily: nw.font.bodyBlack, fontSize: 13, letterSpacing: 3, color: nw.color.creamDim, alignSelf: 'center' },

  eyebrow: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 2, color: nw.color.ember, marginBottom: 10 },
  poem: { fontFamily: nw.font.serif, fontSize: 44, lineHeight: 47, color: nw.color.cream, maxWidth: '94%' },
  place: { fontFamily: nw.font.body, fontSize: 13.5, color: nw.color.creamDim, marginTop: 12 },

  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 26 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: nw.color.ember,
    paddingHorizontal: 20,
    height: 48,
    borderRadius: nw.radius.pill,
    shadowColor: nw.color.ember,
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  ctaTxt: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.emberInk },

  embers: { marginTop: 34, gap: 2 },
  emberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(237,230,214,0.12)',
  },
  spark: { width: 6, height: 6, borderRadius: 3, marginRight: 12 },
  emberName: { flex: 1, fontFamily: nw.font.bodyMed, fontSize: 14, color: nw.color.cream },
  emberChip: { fontFamily: nw.font.bodyMed, fontSize: 11.5, letterSpacing: 0.3 },
});
