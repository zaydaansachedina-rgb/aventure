/**
 * 7 · Dashboard — the home screen as a calm control panel. A top strip of compact
 * stat readouts, then the live quest as a "mission" panel with a circular progress
 * ring, then the crews as a tight data table with status dots. Information-dense
 * and confident, but still warm — utility rendered in firelight.
 *
 * Web→RN: the progress ring is a borderless circle with a single colored arc faked
 * via two half-circle overlays (no SVG); stat strip + table are flex rows.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LAB } from './content';
import { LabAvatars, LabTabBar } from './parts';
import { nw } from './theme';

function Ring({ pct }: { pct: number }) {
  // Fake a 50%+ progress ring: a full sage base circle, an ember right-half that
  // rotates to sweep past 12 o'clock. Good enough for a mock at pct≈0.5.
  return (
    <View style={styles.ring}>
      <View style={styles.ringTrack} />
      <View style={[styles.ringHalf, { transform: [{ rotate: `${pct * 360}deg` }] }]} />
      <View style={styles.ringInner}>
        <Text style={styles.ringPct}>2/4</Text>
        <Text style={styles.ringLabel}>stops</Text>
      </View>
    </View>
  );
}

function Stat({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statVal, accent && { color: nw.color.ember }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function Layout07Dashboard() {
  return (
    <View style={styles.root}>
      <View style={styles.body}>
        <View style={styles.head}>
          <Text style={styles.hello}>{LAB.greeting.hello}</Text>
          <View style={styles.statusPill}>
            <View style={styles.statusDot} />
            <Text style={styles.statusTxt}>1 LIVE</Text>
          </View>
        </View>

        {/* stat strip */}
        <View style={styles.statStrip}>
          <Stat value="3" label="crews" />
          <View style={styles.statDiv} />
          <Stat value="1" label="quest live" accent />
          <View style={styles.statDiv} />
          <Stat value="19h" label="next deadline" />
        </View>

        {/* mission panel */}
        <View style={styles.panel}>
          <View style={{ flex: 1 }}>
            <Text style={styles.panelLabel}>ACTIVE QUEST</Text>
            <Text style={styles.panelTitle}>{LAB.live.title}</Text>
            <Text style={styles.panelMeta}>
              {LAB.live.place} · {LAB.live.when}
            </Text>
            <View style={{ marginTop: 14 }}>
              <LabAvatars items={LAB.live.avatars} more={LAB.live.more} size={28} ring={nw.color.surface} />
            </View>
          </View>
          <Ring pct={0.5} />
        </View>

        <Pressable style={styles.cta}>
          <Text style={styles.ctaTxt}>{LAB.live.cta}</Text>
          <Feather name="arrow-right" size={16} color={nw.color.emberInk} />
        </Pressable>

        {/* crew table */}
        <Text style={styles.tableHead}>CREWS</Text>
        <View style={styles.table}>
          {LAB.crews.map((c, i) => {
            const waiting = c.status === 'waiting';
            return (
              <View key={c.name} style={[styles.tr, i > 0 && styles.trBorder]}>
                <View style={[styles.tDot, { backgroundColor: waiting ? nw.color.ember : nw.color.sage }]} />
                <Text style={styles.tName}>{c.name}</Text>
                <Text style={styles.tDetail}>{c.detail}</Text>
                <Text style={[styles.tChip, { color: waiting ? nw.color.ember : nw.color.sage }]}>{c.chip}</Text>
              </View>
            );
          })}
        </View>

        <View style={{ flex: 1 }} />
      </View>
      <LabTabBar />
    </View>
  );
}

const RING = 86;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 34 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hello: { fontFamily: nw.font.serif, fontSize: 22, lineHeight: 27, color: nw.color.cream, flex: 1 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(232,85,127,0.14)',
    paddingHorizontal: 11,
    height: 26,
    borderRadius: nw.radius.pill,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: nw.color.ember, marginRight: 6 },
  statusTxt: { fontFamily: nw.font.bodyBold, fontSize: 10.5, letterSpacing: 1.2, color: nw.color.ember },

  statStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    paddingVertical: 16,
    marginTop: 18,
  },
  stat: { flex: 1, alignItems: 'center' },
  statVal: { fontFamily: nw.font.serif, fontSize: 26, color: nw.color.cream },
  statLabel: { fontFamily: nw.font.body, fontSize: 11, color: nw.color.sage, marginTop: 2 },
  statDiv: { width: StyleSheet.hairlineWidth, height: 34, backgroundColor: nw.color.line },

  panel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(232,85,127,0.22)',
    padding: 18,
    marginTop: 12,
  },
  panelLabel: { fontFamily: nw.font.bodyBold, fontSize: 10.5, letterSpacing: 1.4, color: nw.color.ember },
  panelTitle: { fontFamily: nw.font.serif, fontSize: 21, lineHeight: 26, color: nw.color.cream, marginTop: 8, maxWidth: '94%' },
  panelMeta: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.creamDim, marginTop: 5 },

  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  ringTrack: { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, borderWidth: 6, borderColor: nw.color.surfaceAlt },
  ringHalf: { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, borderWidth: 6, borderTopColor: nw.color.ember, borderRightColor: nw.color.ember, borderBottomColor: 'transparent', borderLeftColor: 'transparent' },
  ringInner: { alignItems: 'center' },
  ringPct: { fontFamily: nw.font.bodyBold, fontSize: 16, color: nw.color.cream },
  ringLabel: { fontFamily: nw.font.body, fontSize: 10, color: nw.color.sage },

  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: nw.color.ember,
    height: 50,
    borderRadius: 14,
    marginTop: 12,
  },
  ctaTxt: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.emberInk },

  tableHead: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 1.4, color: nw.color.sage, marginTop: 26, marginBottom: 8 },
  table: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    paddingHorizontal: 14,
  },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  trBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: nw.color.line },
  tDot: { width: 8, height: 8, borderRadius: 4, marginRight: 11 },
  tName: { fontFamily: nw.font.bodyBold, fontSize: 14, color: nw.color.cream, width: 130 },
  tDetail: { flex: 1, fontFamily: nw.font.body, fontSize: 11.5, color: nw.color.creamDim },
  tChip: { fontFamily: nw.font.bodyMed, fontSize: 11 },
});
