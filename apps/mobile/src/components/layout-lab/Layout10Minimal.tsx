/**
 * 10 · Minimal (Zen) — radical restraint. Enormous breathing room, a single quiet
 * greeting, the live quest reduced to one understated line with a hairline divider
 * and a small ember dot, and the other crews as the faintest possible list. No
 * cards, no fills — just type, space, and one warm accent. The calm counterweight
 * to the loud layouts; confidence through subtraction.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LAB } from './content';
import { LabAvatars, LabTabBar } from './parts';
import { nw } from './theme';

export default function Layout10Minimal() {
  return (
    <View style={styles.root}>
      <View style={styles.body}>
        <View style={{ flex: 0.9 }} />

        {/* greeting */}
        <Text style={styles.kicker}>{LAB.greeting.sub.toUpperCase()}</Text>
        <Text style={styles.hello}>{LAB.greeting.hello}</Text>

        {/* the one quest, as a quiet line */}
        <View style={styles.quest}>
          <View style={styles.dotRow}>
            <View style={styles.emberDot} />
            <Text style={styles.live}>LIVE · {LAB.live.step.toUpperCase()}</Text>
          </View>
          <Text style={styles.title}>{LAB.live.title}</Text>
          <Text style={styles.meta}>
            {LAB.live.place} · {LAB.live.when}
          </Text>

          <View style={styles.row}>
            <LabAvatars items={LAB.live.avatars} more={LAB.live.more} size={30} ring={nw.color.base} />
            <Pressable style={styles.cta}>
              <Text style={styles.ctaTxt}>{LAB.live.cta}</Text>
              <Feather name="arrow-right" size={16} color={nw.color.ember} />
            </Pressable>
          </View>
        </View>

        <View style={{ flex: 1 }} />

        {/* whisper-quiet crew list */}
        <View style={styles.hairline} />
        {LAB.crews.map((c) => {
          const waiting = c.status === 'waiting';
          return (
            <View key={c.name} style={styles.crewRow}>
              <Text style={styles.crewName}>{c.name}</Text>
              <Text style={[styles.crewChip, { color: waiting ? nw.color.ember : nw.color.sage }]}>{c.chip}</Text>
            </View>
          );
        })}
      </View>
      <LabTabBar floating />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  body: { flex: 1, paddingHorizontal: 28, paddingTop: 30, paddingBottom: 6 },

  kicker: { fontFamily: nw.font.bodyMed, fontSize: 11, letterSpacing: 1.8, color: nw.color.sage, marginBottom: 12 },
  hello: { fontFamily: nw.font.serif, fontSize: 30, lineHeight: 36, color: nw.color.cream },

  quest: { marginTop: 48 },
  dotRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  emberDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: nw.color.ember, marginRight: 9 },
  live: { fontFamily: nw.font.bodyBold, fontSize: 10.5, letterSpacing: 1.6, color: nw.color.ember },
  title: { fontFamily: nw.font.serif, fontSize: 32, lineHeight: 38, color: nw.color.cream, maxWidth: '94%' },
  meta: { fontFamily: nw.font.body, fontSize: 14, color: nw.color.creamDim, marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  ctaTxt: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.ember },

  hairline: { height: StyleSheet.hairlineWidth, backgroundColor: nw.color.line, marginBottom: 4 },
  crewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: nw.color.line,
  },
  crewName: { fontFamily: nw.font.bodyMed, fontSize: 15, color: nw.color.creamDim },
  crewChip: { fontFamily: nw.font.bodyMed, fontSize: 11.5, letterSpacing: 0.5 },
});
