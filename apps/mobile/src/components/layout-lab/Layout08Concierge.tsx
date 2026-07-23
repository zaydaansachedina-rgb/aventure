/**
 * 8 · Concierge — the home screen as a conversation with the Aventure AI. The
 * greeting arrives as a chat bubble from the assistant, the live quest is a rich
 * card the AI "sent", and the other crews appear as suggestion chips / quick
 * replies at the bottom, as if you're mid-thread. Leans into the AI-matchmaker
 * identity of the product.
 *
 * Web→RN: chat rows are flex rows with an avatar gutter; the quest is a bubble
 * with a card inside it; quick replies are a wrapping row of pills.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LAB } from './content';
import { EmberGlow, LabAvatars, LabTabBar } from './parts';
import { nw } from './theme';

function AIAvatar() {
  return (
    <View style={styles.aiAvatar}>
      <EmberGlow size={48} intensity={1.4} style={{ position: 'absolute' }} />
      <Feather name="compass" size={16} color={nw.color.emberInk} />
    </View>
  );
}

export default function Layout08Concierge() {
  return (
    <View style={styles.root}>
      <View style={styles.body}>
        <View style={styles.head}>
          <Text style={styles.brand}>AVENTURE</Text>
          <Text style={styles.now}>now</Text>
        </View>

        {/* greeting bubble */}
        <View style={styles.msgRow}>
          <AIAvatar />
          <View style={{ flex: 1 }}>
            <Text style={styles.aiName}>Aventure</Text>
            <View style={styles.bubble}>
              <Text style={styles.bubbleTxt}>{LAB.greeting.hello.replace(',', ' —')} 👋</Text>
            </View>
            <View style={[styles.bubble, { marginTop: 6 }]}>
              <Text style={styles.bubbleTxt}>
                One quest&apos;s live right now. The crew&apos;s already moving — you&apos;re on {LAB.live.step.toLowerCase()}.
              </Text>
            </View>
          </View>
        </View>

        {/* quest card bubble */}
        <View style={styles.msgRow}>
          <View style={styles.gutter} />
          <View style={{ flex: 1 }}>
            <View style={styles.questCard}>
              <View style={styles.liveChip}>
                <View style={styles.liveDot} />
                <Text style={styles.liveTxt}>LIVE</Text>
              </View>
              <Text style={styles.questTitle}>{LAB.live.title}</Text>
              <Text style={styles.questMeta}>
                {LAB.live.place} · {LAB.live.when}
              </Text>
              <View style={styles.questFoot}>
                <LabAvatars items={LAB.live.avatars} more={LAB.live.more} size={30} ring={nw.color.surfaceAlt} />
                <Pressable style={styles.cta}>
                  <Text style={styles.ctaTxt}>{LAB.live.cta}</Text>
                  <Feather name="arrow-right" size={15} color={nw.color.emberInk} />
                </Pressable>
              </View>
            </View>
          </View>
        </View>

        <View style={{ flex: 1 }} />

        {/* quick replies — other crews */}
        <Text style={styles.qrLabel}>YOUR OTHER CREWS</Text>
        <View style={styles.quickRow}>
          {LAB.crews.map((c) => {
            const waiting = c.status === 'waiting';
            return (
              <Pressable key={c.name} style={[styles.qr, waiting && styles.qrWaiting]}>
                <View style={[styles.qrDot, { backgroundColor: waiting ? nw.color.ember : nw.color.sage }]} />
                <Text style={styles.qrName}>{c.name}</Text>
                <Text style={[styles.qrChip, { color: waiting ? nw.color.ember : nw.color.sage }]}>{c.chip}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* composer (decorative) */}
        <View style={styles.composer}>
          <Text style={styles.composerPlaceholder}>Ask Aventure to plan something…</Text>
          <View style={styles.send}>
            <Feather name="arrow-up" size={16} color={nw.color.emberInk} />
          </View>
        </View>
      </View>
      <LabTabBar />
    </View>
  );
}

const GUTTER = 38;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 34 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 20 },
  brand: { fontFamily: nw.font.bodyBlack, fontSize: 13, letterSpacing: 3, color: nw.color.cream },
  now: { fontFamily: nw.font.body, fontSize: 11, color: nw.color.sage },

  msgRow: { flexDirection: 'row', marginBottom: 14 },
  gutter: { width: GUTTER },
  aiAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: nw.color.ember,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 20,
    overflow: 'hidden',
  },
  aiName: { fontFamily: nw.font.bodyBold, fontSize: 12, color: nw.color.sage, marginBottom: 6, marginLeft: 2 },
  bubble: {
    alignSelf: 'flex-start',
    backgroundColor: nw.color.surface,
    borderRadius: 18,
    borderTopLeftRadius: 6,
    paddingHorizontal: 15,
    paddingVertical: 11,
    maxWidth: '94%',
  },
  bubbleTxt: { fontFamily: nw.font.body, fontSize: 14.5, lineHeight: 20, color: nw.color.cream },

  questCard: {
    backgroundColor: nw.color.surfaceAlt,
    borderRadius: 18,
    borderTopLeftRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(232,85,127,0.25)',
    padding: 16,
  },
  liveChip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: 10 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: nw.color.ember, marginRight: 6 },
  liveTxt: { fontFamily: nw.font.bodyBold, fontSize: 10, letterSpacing: 1.2, color: nw.color.ember },
  questTitle: { fontFamily: nw.font.serif, fontSize: 21, lineHeight: 26, color: nw.color.cream, maxWidth: '92%' },
  questMeta: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.creamDim, marginTop: 5 },
  questFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: nw.color.ember,
    paddingHorizontal: 15,
    height: 40,
    borderRadius: 12,
  },
  ctaTxt: { fontFamily: nw.font.bodyBold, fontSize: 13.5, color: nw.color.emberInk },

  qrLabel: { fontFamily: nw.font.bodyBold, fontSize: 10.5, letterSpacing: 1.4, color: nw.color.sage, marginBottom: 10, marginLeft: 2 },
  quickRow: { gap: 8, marginBottom: 14 },
  qr: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderRadius: nw.radius.pill,
    paddingHorizontal: 14,
    height: 44,
  },
  qrWaiting: { borderColor: 'rgba(232,85,127,0.3)' },
  qrDot: { width: 7, height: 7, borderRadius: 4, marginRight: 10 },
  qrName: { flex: 1, fontFamily: nw.font.bodyMed, fontSize: 14, color: nw.color.cream },
  qrChip: { fontFamily: nw.font.bodyMed, fontSize: 11.5 },

  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderRadius: nw.radius.pill,
    paddingLeft: 18,
    paddingRight: 6,
    height: 52,
    marginBottom: 6,
  },
  composerPlaceholder: { flex: 1, fontFamily: nw.font.body, fontSize: 14, color: nw.color.sage },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: nw.color.ember, alignItems: 'center', justifyContent: 'center' },
});
