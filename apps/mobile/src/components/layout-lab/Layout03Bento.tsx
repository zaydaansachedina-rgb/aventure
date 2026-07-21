/**
 * 3 · Bento Grid — modular tiles. The home screen as a Japanese bento box: a wide
 * hero tile for the live quest, then a 2-up row of smaller tiles (a stat + a crew),
 * then a final crew tile. Everything is a rounded card on a tight grid, so the eye
 * reads it as one composed object rather than a scrolling list.
 *
 * Web→RN: CSS grid → flex rows with gap; the hero tile carries the EmberGlow.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LAB } from './content';
import { EmberGlow, LabAvatars, LabTabBar } from './parts';
import { nw } from './theme';

export default function Layout03Bento() {
  const [waitingCrew, quietCrew] = LAB.crews;
  return (
    <View style={styles.root}>
      <View style={styles.body}>
        <View style={styles.head}>
          <View>
            <Text style={styles.hello}>{LAB.greeting.hello}</Text>
            <Text style={styles.sub}>{LAB.greeting.sub}</Text>
          </View>
          <View style={styles.bell}>
            <Feather name="bell" size={18} color={nw.color.cream} />
          </View>
        </View>

        {/* Hero tile — wide */}
        <View style={[styles.tile, styles.heroTile]}>
          <EmberGlow size={220} intensity={1.2} style={{ position: 'absolute', top: -70, right: -50 }} />
          <View style={styles.liveChip}>
            <View style={styles.liveDot} />
            <Text style={styles.liveTxt}>LIVE · {LAB.live.step.toUpperCase()}</Text>
          </View>
          <Text style={styles.heroTitle}>{LAB.live.title}</Text>
          <Text style={styles.heroMeta}>
            {LAB.live.place} · {LAB.live.when}
          </Text>
          <View style={styles.heroFoot}>
            <LabAvatars items={LAB.live.avatars} more={LAB.live.more} size={32} />
            <Pressable style={styles.cta}>
              <Text style={styles.ctaTxt}>{LAB.live.cta}</Text>
              <Feather name="arrow-right" size={15} color={nw.color.emberInk} />
            </Pressable>
          </View>
        </View>

        {/* 2-up row: stat tile + waiting-crew tile */}
        <View style={styles.row}>
          <View style={[styles.tile, styles.halfTile, { backgroundColor: nw.color.surfaceAlt }]}>
            <Text style={styles.statNum}>3</Text>
            <Text style={styles.statLabel}>crews</Text>
            <View style={{ flex: 1 }} />
            <Text style={styles.statHint}>1 quest live now</Text>
          </View>

          <Pressable style={[styles.tile, styles.halfTile]}>
            <View style={[styles.miniChip, { backgroundColor: 'rgba(232,150,90,0.14)' }]}>
              <Text style={{ color: nw.color.ember, fontFamily: nw.font.bodyMed, fontSize: 10.5 }}>{waitingCrew.chip}</Text>
            </View>
            <View style={{ flex: 1 }} />
            <Text style={styles.tileName}>{waitingCrew.name}</Text>
            <Text style={styles.tileDetail}>{waitingCrew.detail}</Text>
          </Pressable>
        </View>

        {/* Final crew tile — wide */}
        <Pressable style={[styles.tile, styles.wideCrew]}>
          <View style={styles.crewDot}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: nw.color.sage }} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tileName}>{quietCrew.name}</Text>
            <Text style={styles.tileDetail}>{quietCrew.detail}</Text>
          </View>
          <View style={[styles.miniChip, { backgroundColor: 'rgba(159,179,154,0.12)' }]}>
            <Text style={{ color: nw.color.sage, fontFamily: nw.font.bodyMed, fontSize: 10.5 }}>{quietCrew.chip}</Text>
          </View>
        </Pressable>

        <View style={{ flex: 1 }} />
      </View>
      <LabTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 34 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 16 },
  hello: { fontFamily: nw.font.serif, fontSize: 23, lineHeight: 28, color: nw.color.cream },
  sub: { fontFamily: nw.font.body, fontSize: 13, color: nw.color.sage, marginTop: 4 },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tile: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 18,
    overflow: 'hidden',
  },
  heroTile: {
    borderColor: 'rgba(232,150,90,0.25)',
    marginBottom: 12,
  },
  liveChip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: 12 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: nw.color.ember, marginRight: 7 },
  liveTxt: { fontFamily: nw.font.bodyBold, fontSize: 10.5, letterSpacing: 1.2, color: nw.color.ember },
  heroTitle: { fontFamily: nw.font.serif, fontSize: 24, lineHeight: 29, color: nw.color.cream, maxWidth: '86%' },
  heroMeta: { fontFamily: nw.font.body, fontSize: 13.5, color: nw.color.creamDim, marginTop: 6 },
  heroFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: nw.color.ember,
    paddingHorizontal: 16,
    height: 42,
    borderRadius: 13,
  },
  ctaTxt: { fontFamily: nw.font.bodyBold, fontSize: 14, color: nw.color.emberInk },

  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  halfTile: { flex: 1, height: 140 },
  statNum: { fontFamily: nw.font.serif, fontSize: 44, lineHeight: 46, color: nw.color.ember },
  statLabel: { fontFamily: nw.font.bodyMed, fontSize: 14, color: nw.color.cream, marginTop: 2 },
  statHint: { fontFamily: nw.font.body, fontSize: 12, color: nw.color.creamDim },

  miniChip: { alignSelf: 'flex-start', paddingHorizontal: 9, height: 22, borderRadius: nw.radius.pill, alignItems: 'center', justifyContent: 'center' },
  tileName: { fontFamily: nw.font.bodyBold, fontSize: 14.5, color: nw.color.cream, marginTop: 8 },
  tileDetail: { fontFamily: nw.font.body, fontSize: 11.5, color: nw.color.creamDim, marginTop: 3 },

  wideCrew: { flexDirection: 'row', alignItems: 'center' },
  crewDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: nw.color.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
});
