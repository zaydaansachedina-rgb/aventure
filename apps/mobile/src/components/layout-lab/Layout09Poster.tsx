/**
 * 9 · Poster (WILD) — brutalist gig-poster energy. Oversized stacked type that runs
 * to the edges, a solid ember slab rotated slightly off-axis, hard rules, an index
 * number, and grain pressed over the whole thing like a screen-printed flyer. Loud,
 * graphic, maximal — the design-forward shock pick next to the calm ones.
 *
 * Web→RN: rotation via transform; the "print" texture is LabNoise over an ember
 * slab and the base; type is set huge with negative tracking and tight leading.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LAB } from './content';
import { LabAvatars, LabNoise, LabTabBar } from './parts';
import { nw } from './theme';

export default function Layout09Poster() {
  return (
    <View style={styles.root}>
      <LabNoise density={180} opacity={0.4} seed={9} />

      <View style={styles.body}>
        {/* top meta bar */}
        <View style={styles.metaBar}>
          <Text style={styles.metaTxt}>AVENTURE</Text>
          <Text style={styles.metaTxt}>{LAB.live.when.toUpperCase()} / {LAB.live.place.toUpperCase()}</Text>
        </View>
        <View style={styles.ruleThick} />

        {/* giant headline */}
        <Text style={styles.huge}>TONIGHT</Text>
        <Text style={styles.greet}>{LAB.greeting.hello}</Text>

        {/* rotated ember slab */}
        <View style={styles.slab}>
          <LabNoise density={120} opacity={0.3} seed={91} tint={nw.color.emberInk} />
          <Text style={styles.slabIndex}>01</Text>
          <Text style={styles.slabTitle}>{LAB.live.title}</Text>
          <View style={styles.slabFoot}>
            <Text style={styles.slabStep}>{LAB.live.step.toUpperCase()}</Text>
            <LabAvatars items={LAB.live.avatars} more={LAB.live.more} size={28} ring={nw.color.ember} />
          </View>
        </View>

        <Pressable style={styles.cta}>
          <Text style={styles.ctaTxt}>{LAB.live.cta.toUpperCase()}</Text>
          <Feather name="arrow-right" size={18} color={nw.color.cream} />
        </Pressable>

        <View style={{ flex: 1 }} />

        {/* index of crews — flyer footer */}
        <View style={styles.ruleThin} />
        {LAB.crews.map((c, i) => {
          const waiting = c.status === 'waiting';
          return (
            <View key={c.name} style={styles.idxRow}>
              <Text style={styles.idxNum}>{String(i + 2).padStart(2, '0')}</Text>
              <Text style={styles.idxName}>{c.name.toUpperCase()}</Text>
              <Text style={[styles.idxChip, { color: waiting ? nw.color.ember : nw.color.sage }]}>{c.chip.toUpperCase()}</Text>
            </View>
          );
        })}
      </View>
      <LabTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base, overflow: 'hidden' },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 34 },

  metaBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaTxt: { fontFamily: nw.font.bodyBold, fontSize: 10.5, letterSpacing: 1.4, color: nw.color.cream },
  ruleThick: { height: 3, backgroundColor: nw.color.cream, marginTop: 8 },

  huge: {
    fontFamily: nw.font.serif,
    fontSize: 72,
    lineHeight: 72,
    letterSpacing: -2,
    color: nw.color.cream,
    marginTop: 10,
  },
  greet: { fontFamily: nw.font.bodyMed, fontSize: 14, color: nw.color.sage, marginTop: 4, marginBottom: 18 },

  slab: {
    backgroundColor: nw.color.ember,
    borderRadius: 4,
    padding: 20,
    transform: [{ rotate: '-1.6deg' }],
    overflow: 'hidden',
    shadowColor: nw.color.ember,
    shadowOpacity: 0.4,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  slabIndex: { fontFamily: nw.font.serif, fontSize: 14, color: nw.color.emberInk, opacity: 0.7, marginBottom: 4 },
  slabTitle: { fontFamily: nw.font.serif, fontSize: 34, lineHeight: 36, color: nw.color.emberInk, maxWidth: '94%' },
  slabFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  slabStep: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 1.6, color: nw.color.emberInk },

  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: nw.color.base,
    borderWidth: 2,
    borderColor: nw.color.cream,
    height: 54,
    borderRadius: 4,
    marginTop: 18,
  },
  ctaTxt: { fontFamily: nw.font.bodyBlack, fontSize: 15, letterSpacing: 1.5, color: nw.color.cream },

  ruleThin: { height: StyleSheet.hairlineWidth, backgroundColor: nw.color.cream, opacity: 0.4, marginBottom: 4 },
  idxRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(237,230,214,0.18)' },
  idxNum: { fontFamily: nw.font.serif, fontSize: 18, color: nw.color.sage, width: 38 },
  idxName: { flex: 1, fontFamily: nw.font.bodyBold, fontSize: 14, letterSpacing: 0.5, color: nw.color.cream },
  idxChip: { fontFamily: nw.font.bodyBold, fontSize: 10.5, letterSpacing: 1 },
});
