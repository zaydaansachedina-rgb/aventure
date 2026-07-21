/**
 * Home · STATE A — Quest live. The night unfolding on a vertical timeline thread.
 * A glowing, pulsing "NOW" node carries the live quest card (title, place, the
 * sub-stop list with the current stop highlighted, crew avatars, Open quest); the
 * other crews branch off the same thread below as quieter nodes.
 * Based on layout-lab #6 · Timeline, promoted to the real Nature × Warm theme.
 */
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatars, EmberGlow, Greeting, PulseNode } from '@/components/home/parts';
import { YourQuestsRail } from '@/components/home/QuestBits';
import { HOME, greeting } from '@/components/home/content';
import { crewByName } from '@/data/crews';
import { MY_QUESTS } from '@/data/quests';
import { nw } from '@/theme/natureWarm';

const SPINE_X = 15; // center of the dot column, for the connector line

export default function HomeLive() {
  const router = useRouter();
  const { live } = HOME;

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <View style={styles.pad}>
      <Greeting hello={greeting(HOME.name)} sub={`You're in ${HOME.crewCount} crews · 1 quest live`} />

      <View style={styles.thread}>
        {/* connector spine behind the nodes */}
        <View style={styles.spine} />

        {/* NOW node — live quest */}
        <View style={styles.node}>
          <View style={styles.nowGutter}>
            <EmberGlow size={64} intensity={1.6} style={{ position: 'absolute' }} />
            <PulseNode size={16} />
          </View>
          <View style={styles.nodeBody}>
            <Text style={styles.nowLabel}>NOW · {live.stepLabel}</Text>
            <View style={styles.liveCard}>
              <Text style={styles.liveTitle}>{live.title}</Text>
              <Text style={styles.liveMeta}>
                {live.place} · {live.when}
              </Text>

              {/* sub-stop list */}
              <View style={styles.stops}>
                {live.stops.map((s, i) => {
                  const done = i < live.currentStop;
                  const current = i === live.currentStop;
                  return (
                    <View key={s} style={styles.stopRow}>
                      <View style={[styles.tick, done && styles.tickDone, current && styles.tickNow]} />
                      <Text
                        style={[
                          styles.stopTxt,
                          done && { opacity: 0.5 },
                          current && { color: nw.color.cream, fontFamily: nw.font.bodyMed },
                        ]}>
                        {s}
                      </Text>
                      {current && <Text style={styles.youAreHere}>NOW</Text>}
                    </View>
                  );
                })}
              </View>

              <View style={styles.liveFoot}>
                <Avatars items={live.avatars} more={live.more} size={30} ring={nw.color.surface} />
                <Pressable style={styles.cta} onPress={() => router.push('/quest-command')}>
                  <Text style={styles.ctaTxt}>Open quest</Text>
                  <Feather name="arrow-right" size={15} color={nw.color.emberInk} />
                </Pressable>
              </View>
            </View>
          </View>
        </View>

        {/* other crews branch off the thread */}
        {HOME.crews.map((c) => {
          const waiting = c.status === 'waiting';
          return (
            <View key={c.name} style={styles.node}>
              <View style={styles.idleGutter}>
                <View style={[styles.idleDot, { borderColor: waiting ? nw.color.ember : nw.color.line }]} />
              </View>
              <Pressable
                style={styles.crewRow}
                onPress={() => router.push({ pathname: '/crew-profile', params: { crew: crewByName(c.name)?.id ?? '' } })}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.crewName}>{c.name}</Text>
                  <Text style={styles.crewDetail}>{c.detail}</Text>
                </View>
                <Text style={[styles.crewChip, { color: waiting ? nw.color.ember : nw.color.sage }]}>{c.chip}</Text>
              </Pressable>
            </View>
          );
        })}

        {/* start a quest with a crew — final node on the thread */}
        <View style={styles.node}>
          <View style={styles.idleGutter}>
            <View style={[styles.idleDot, { borderColor: nw.color.line }]} />
          </View>
          <Pressable style={styles.ghostRow} onPress={() => router.push('/quest-initiated')}>
            <View style={styles.ghostPlus}>
              <Feather name="plus" size={16} color={nw.color.ember} />
            </View>
            <Text style={styles.ghostTxt}>Start a quest with a crew</Text>
            <Feather name="arrow-right" size={16} color={nw.color.sage} />
          </Pressable>
        </View>
      </View>
      </View>

      {/* The live quest is already the hero above, so the rail shows the rest. */}
      <YourQuestsRail quests={MY_QUESTS.filter((q) => q.status !== 'live')} label="YOUR OTHER QUESTS" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 12, paddingBottom: 24 },
  pad: { paddingHorizontal: 20 },

  thread: { position: 'relative', marginTop: 26 },
  spine: { position: 'absolute', left: SPINE_X, top: 8, bottom: 22, width: 2, backgroundColor: nw.color.line },
  node: { flexDirection: 'row', marginBottom: 16 },

  nowGutter: { width: 32, alignItems: 'center', paddingTop: 2 },
  idleGutter: { width: 32, alignItems: 'center', paddingTop: 6 },
  idleDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: nw.color.base, borderWidth: 2 },

  nodeBody: { flex: 1, marginLeft: 8 },
  nowLabel: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 1.4, color: nw.color.ember, marginBottom: 10, marginTop: 2 },
  liveCard: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(232,150,90,0.25)',
    padding: 18,
    shadowColor: nw.color.ember,
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  liveTitle: {
    fontFamily: nw.font.serif,
    fontSize: 23,
    lineHeight: 28,
    color: nw.color.cream,
    textDecorationLine: 'none',
  },
  liveMeta: { fontFamily: nw.font.body, fontSize: 13, color: nw.color.creamDim, marginTop: 5 },

  stops: { marginTop: 16, gap: 11 },
  stopRow: { flexDirection: 'row', alignItems: 'center' },
  tick: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: nw.color.line, marginRight: 11 },
  tickDone: { backgroundColor: nw.color.sage, borderColor: nw.color.sage },
  tickNow: { backgroundColor: nw.color.ember, borderColor: nw.color.ember },
  stopTxt: { flex: 1, fontFamily: nw.font.body, fontSize: 13.5, color: nw.color.creamDim },
  youAreHere: { fontFamily: nw.font.bodyBold, fontSize: 9.5, letterSpacing: 1.2, color: nw.color.ember },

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

  crewRow: {
    flex: 1,
    marginLeft: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 15,
  },
  crewName: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.cream },
  crewDetail: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.creamDim, marginTop: 3 },
  crewChip: { fontFamily: nw.font.bodyMed, fontSize: 11.5 },

  ghostRow: {
    flex: 1,
    marginLeft: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    paddingHorizontal: 15,
    paddingVertical: 15,
  },
  ghostPlus: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(232,150,90,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostTxt: { flex: 1, fontFamily: nw.font.bodyMed, fontSize: 14.5, color: nw.color.cream },
});
