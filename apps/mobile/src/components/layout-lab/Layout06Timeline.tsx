/**
 * 6 · Timeline — the home screen as tonight's itinerary on a vertical thread. A
 * single connector line runs top-to-bottom; the live quest sits on a glowing "NOW"
 * node with its stops beneath it, and the other crews hang lower on the same thread
 * as upcoming/idle nodes. Reads as a day unfolding in time, not a list of cards.
 *
 * Web→RN: the spine is an absolutely-positioned 2px View behind a column of nodes;
 * each node is a dot on the line with content to its right.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LAB } from './content';
import { EmberGlow, LabAvatars, LabTabBar } from './parts';
import { nw } from './theme';

const STOPS = ['Speakeasy — arrive & settle', 'Late-night eats', 'Cocktail crawl', 'Last call'];

export default function Layout06Timeline() {
  return (
    <View style={styles.root}>
      <View style={styles.body}>
        <Text style={styles.hello}>{LAB.greeting.hello}</Text>
        <Text style={styles.sub}>{LAB.greeting.sub}</Text>

        <View style={styles.thread}>
          {/* the spine */}
          <View style={styles.spine} />

          {/* NOW node — live quest */}
          <View style={styles.node}>
            <View style={styles.nowDotWrap}>
              <EmberGlow size={70} intensity={1.6} style={{ position: 'absolute' }} />
              <View style={styles.nowDot} />
            </View>
            <View style={styles.nodeBody}>
              <Text style={styles.nowLabel}>NOW · {LAB.live.step.toUpperCase()}</Text>
              <View style={styles.liveCard}>
                <Text style={styles.liveTitle}>{LAB.live.title}</Text>
                <Text style={styles.liveMeta}>
                  {LAB.live.place} · {LAB.live.when}
                </Text>
                {/* stop sub-list */}
                <View style={styles.stops}>
                  {STOPS.map((s, i) => {
                    const done = i < 1;
                    const current = i === 1;
                    return (
                      <View key={s} style={styles.stopRow}>
                        <View style={[styles.stopTick, current && styles.stopTickNow, done && styles.stopTickDone]} />
                        <Text style={[styles.stopTxt, current && { color: nw.color.cream, fontFamily: nw.font.bodyMed }, done && { opacity: 0.5 }]}>
                          {s}
                        </Text>
                      </View>
                    );
                  })}
                </View>
                <View style={styles.liveFoot}>
                  <LabAvatars items={LAB.live.avatars} more={LAB.live.more} size={30} />
                  <Pressable style={styles.cta}>
                    <Text style={styles.ctaTxt}>{LAB.live.cta}</Text>
                    <Feather name="arrow-right" size={15} color={nw.color.emberInk} />
                  </Pressable>
                </View>
              </View>
            </View>
          </View>

          {/* later nodes — other crews */}
          {LAB.crews.map((c) => {
            const waiting = c.status === 'waiting';
            return (
              <View key={c.name} style={styles.node}>
                <View style={styles.dotWrap}>
                  <View style={[styles.idleDot, { borderColor: waiting ? nw.color.ember : nw.color.line }]} />
                </View>
                <View style={[styles.nodeBody, styles.laterBody]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.laterName}>{c.name}</Text>
                    <Text style={styles.laterDetail}>{c.detail}</Text>
                  </View>
                  <Text style={[styles.laterChip, { color: waiting ? nw.color.ember : nw.color.sage }]}>{c.chip}</Text>
                </View>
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

const SPINE_X = 15; // center of the dot column

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  body: { flex: 1, paddingHorizontal: 22, paddingTop: 34 },
  hello: { fontFamily: nw.font.serif, fontSize: 25, lineHeight: 30, color: nw.color.cream },
  sub: { fontFamily: nw.font.body, fontSize: 14, color: nw.color.sage, marginTop: 6, marginBottom: 26 },

  thread: { position: 'relative' },
  spine: {
    position: 'absolute',
    left: SPINE_X,
    top: 8,
    bottom: 24,
    width: 2,
    backgroundColor: nw.color.line,
  },
  node: { flexDirection: 'row', marginBottom: 18 },

  nowDotWrap: { width: 32, alignItems: 'center', paddingTop: 2 },
  nowDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: nw.color.ember, borderWidth: 3, borderColor: nw.color.base },
  dotWrap: { width: 32, alignItems: 'center', paddingTop: 6 },
  idleDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: nw.color.base, borderWidth: 2 },

  nodeBody: { flex: 1, marginLeft: 8 },
  nowLabel: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 1.4, color: nw.color.ember, marginBottom: 10, marginTop: 2 },
  liveCard: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(232,85,127,0.25)',
    padding: 18,
  },
  liveTitle: { fontFamily: nw.font.serif, fontSize: 22, lineHeight: 27, color: nw.color.cream },
  liveMeta: { fontFamily: nw.font.body, fontSize: 13, color: nw.color.creamDim, marginTop: 5 },
  stops: { marginTop: 16, gap: 11 },
  stopRow: { flexDirection: 'row', alignItems: 'center' },
  stopTick: { width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: nw.color.line, marginRight: 11 },
  stopTickDone: { backgroundColor: nw.color.sage, borderColor: nw.color.sage },
  stopTickNow: { backgroundColor: nw.color.ember, borderColor: nw.color.ember },
  stopTxt: { fontFamily: nw.font.body, fontSize: 13.5, color: nw.color.creamDim },
  liveFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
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

  laterBody: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 15,
  },
  laterName: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.cream },
  laterDetail: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.creamDim, marginTop: 3 },
  laterChip: { fontFamily: nw.font.bodyMed, fontSize: 11.5 },
});
