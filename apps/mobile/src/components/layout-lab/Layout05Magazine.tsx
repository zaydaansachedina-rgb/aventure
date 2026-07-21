/**
 * 5 · Magazine / Editorial — the home screen as a nightlife magazine cover.
 * Editorial masthead, asymmetric margins, a "featured tonight" treatment with a
 * huge serif title overlapping an image block, a rotated caption, mixed type
 * sizes, and an indexed "also in rotation" list. Art-directed and unexpected.
 *
 * Web→RN: the "image" block is an expo-linear-gradient (no photo asset); the
 * overlapping headline is a sibling drawn over the block via negative margin
 * (no CSS z-index needed); the side caption uses an RN rotate transform.
 */
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LAB } from './content';
import { LabAvatars, LabTabBar } from './parts';
import { nw } from './theme';

export default function Layout05Magazine() {
  return (
    <View style={styles.root}>
      <View style={styles.body}>
        {/* Masthead */}
        <View style={styles.masthead}>
          <Text style={styles.brand}>AVENTURE</Text>
          <Text style={styles.issue}>TONIGHT&apos;S ISSUE</Text>
        </View>
        <View style={styles.rule} />

        {/* Editorial greeting — small serif, asymmetric indent */}
        <Text style={styles.greet}>{LAB.greeting.hello}</Text>
        <Text style={styles.greetSub}>{LAB.greeting.sub}</Text>

        {/* Featured */}
        <Text style={styles.kicker}>FEATURED TONIGHT · {LAB.live.place.toUpperCase()}</Text>

        <View style={styles.featureBlock}>
          <LinearGradient
            colors={[nw.color.ember, nw.color.emberDeep, nw.color.base]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Rotated side caption */}
          <View style={styles.sideCapWrap}>
            <Text style={styles.sideCap}>{LAB.live.step.toUpperCase()}</Text>
          </View>
          <Text style={styles.featureWhen}>{LAB.live.when.toUpperCase()}</Text>
        </View>

        {/* Overlapping masthead headline */}
        <Text style={styles.featureTitle}>{LAB.live.title}</Text>

        <View style={styles.featureFooter}>
          <LabAvatars items={LAB.live.avatars} more={LAB.live.more} size={32} ring={nw.color.base} />
          <Pressable style={styles.openLink}>
            <Text style={styles.openLinkTxt}>{LAB.live.cta}</Text>
            <Feather name="arrow-up-right" size={17} color={nw.color.ember} />
          </Pressable>
        </View>

        {/* Also in rotation */}
        <Text style={styles.sectionLabel}>ALSO IN ROTATION</Text>
        {LAB.crews.map((c, i) => (
          <View key={c.name} style={styles.editRow}>
            <Text style={styles.index}>{String(i + 1).padStart(2, '0')}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.editName}>{c.name}</Text>
              <Text style={styles.editDetail}>{c.detail}</Text>
            </View>
            <Text style={[styles.editChip, { color: c.status === 'waiting' ? nw.color.ember : nw.color.sage }]}>
              {c.chip}
            </Text>
          </View>
        ))}

        <View style={{ flex: 1 }} />
      </View>
      <LabTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  body: { flex: 1, paddingHorizontal: 22, paddingTop: 30 },

  masthead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  brand: { fontFamily: nw.font.bodyBlack, fontSize: 14, letterSpacing: 3, color: nw.color.cream },
  issue: { fontFamily: nw.font.body, fontSize: 10.5, letterSpacing: 1.6, color: nw.color.sage, marginBottom: 1 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: nw.color.line, marginTop: 10, marginBottom: 18 },

  greet: { fontFamily: nw.font.serifMid, fontSize: 22, lineHeight: 27, color: nw.color.cream, paddingLeft: 2 },
  greetSub: { fontFamily: nw.font.body, fontSize: 13, color: nw.color.sage, marginTop: 4, paddingLeft: 2 },

  kicker: {
    fontFamily: nw.font.bodyBold,
    fontSize: 10.5,
    letterSpacing: 1.6,
    color: nw.color.ember,
    marginTop: 26,
    marginBottom: 12,
  },
  featureBlock: {
    height: 200,
    borderRadius: 18,
    overflow: 'hidden',
    justifyContent: 'flex-start',
  },
  sideCapWrap: {
    position: 'absolute',
    left: -28,
    top: 78,
    transform: [{ rotate: '-90deg' }],
  },
  sideCap: { fontFamily: nw.font.bodyBold, fontSize: 11, letterSpacing: 2.2, color: nw.color.emberInk },
  featureWhen: {
    alignSelf: 'flex-end',
    fontFamily: nw.font.bodyBold,
    fontSize: 11,
    letterSpacing: 2,
    color: nw.color.emberInk,
    margin: 14,
  },

  featureTitle: {
    fontFamily: nw.font.serif,
    fontSize: 40,
    lineHeight: 42,
    color: nw.color.cream,
    marginTop: -34, // overlap the block
    marginLeft: -2,
    maxWidth: '94%',
  },
  featureFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  openLink: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  openLinkTxt: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.ember },

  sectionLabel: {
    fontFamily: nw.font.bodyBold,
    fontSize: 10.5,
    letterSpacing: 1.6,
    color: nw.color.sage,
    marginTop: 34,
    marginBottom: 6,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: nw.color.line,
  },
  index: { fontFamily: nw.font.serif, fontSize: 26, color: nw.color.sage, width: 46, opacity: 0.6 },
  editName: { fontFamily: nw.font.serifMid, fontSize: 18, color: nw.color.cream },
  editDetail: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.creamDim, marginTop: 3 },
  editChip: { fontFamily: nw.font.bodyMed, fontSize: 11.5, letterSpacing: 0.3 },
});
