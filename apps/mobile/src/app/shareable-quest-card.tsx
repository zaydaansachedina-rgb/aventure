import { Feather } from '@expo/vector-icons';
import { Alert, Share, StyleSheet, View } from 'react-native';
import { AppHeader, Button, Screen, Txt } from '@/components/ui';
import { Fonts, palette, radius } from '@/constants/theme';

// Mock quest — in the real app this comes from the finished quest record.
const QUEST = {
  name: 'Sunset Kayak & Tacos',
  crew: 'Frosh Week Forever',
  date: 'May 24, 2026',
  rating: 5,
  // 3-photo collage. No real assets yet — warm avatar fills stand in for photos
  // so the card still reads as a postable collage (same trick as memories.tsx).
  photos: [palette.avA, palette.avC, palette.avD] as const,
};

const SHARE_MESSAGE =
  `We just finished "${QUEST.name}" with ${QUEST.crew} on Aventure 🌅\n` +
  `Your crew. Your quest. Your world. → aventure.world`;

export default function ShareableQuestCard() {
  const onShare = async () => {
    try {
      // RN built-in share sheet. On a real device the rendered card would be
      // captured to an image and attached; here we share the caption + link.
      await Share.share({ message: SHARE_MESSAGE });
    } catch {
      // user dismissed or share failed — nothing to do.
    }
  };

  const onSave = () => {
    // TODO: wire expo-media-library — capture the <QuestCard /> view to a PNG
    // (react-native-view-shot) and saveToLibraryAsync() into the camera roll.
    Alert.alert('Saved to camera roll', 'Your quest card is ready to post.');
  };

  return (
    <Screen scroll contentStyle={{ paddingBottom: 40 }}>
      <AppHeader wordmark={false} title="Share your quest" back />
      <View style={{ padding: 24 }}>
        <Txt variant="section">Your quest card</Txt>
        <Txt variant="secondary" color={palette.muted} style={{ marginTop: 6, marginBottom: 22 }}>
          Auto-made for the crew. Post it to your story, save it forever.
        </Txt>

        <QuestCard />

        <Button label="Share" icon="share-2" style={{ marginTop: 26 }} onPress={onShare} />
        <Button
          label="Save to camera roll"
          icon="download"
          variant="ghost"
          style={{ marginTop: 12 }}
          onPress={onSave}
        />
        <Txt
          variant="caption"
          color={palette.muted}
          style={{ textAlign: 'center', marginTop: 14 }}>
          Saves a square image, perfect for Instagram & TikTok.
        </Txt>
      </View>
    </Screen>
  );
}

/**
 * The shareable artwork itself. Built as a self-contained, screenshot-ready card
 * so it can later be captured straight to an image. Warm linen frame, terracotta
 * accents, ink text, subtle Aventure branding — designed to look good in a feed.
 */
function QuestCard() {
  return (
    <View style={styles.card}>
      {/* Top band — label + date */}
      <View style={styles.topRow}>
        <View style={styles.brandTag}>
          <Feather name="star" size={11} color={palette.ink} />
          <Txt
            variant="label"
            color={palette.ink}
            style={{ marginLeft: 6, marginBottom: 0 }}>
            Aventure Quest
          </Txt>
        </View>
        <Txt variant="caption" color={palette.muted}>
          {QUEST.date}
        </Txt>
      </View>

      {/* Title + crew */}
      <Txt style={styles.title}>{QUEST.name}</Txt>
      <View style={styles.crewRow}>
        <Feather name="users" size={13} color={palette.secondary} />
        <Txt variant="secondary" color={palette.secondary} style={{ marginLeft: 6 }}>
          {QUEST.crew}
        </Txt>
        <View style={styles.dot} />
        <View style={{ flexDirection: 'row', gap: 2 }}>
          {Array.from({ length: QUEST.rating }).map((_, i) => (
            <Feather key={i} name="star" size={12} color={palette.primary} />
          ))}
        </View>
      </View>

      {/* 3-photo collage — one tall left, two stacked right */}
      <View style={styles.collage}>
        <PhotoTile color={QUEST.photos[0]} style={{ flex: 1.5 }} />
        <View style={{ flex: 1, gap: 6 }}>
          <PhotoTile color={QUEST.photos[1]} style={{ flex: 1 }} />
          <PhotoTile color={QUEST.photos[2]} style={{ flex: 1 }} />
        </View>
      </View>

      {/* Branding footer */}
      <View style={styles.footer}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={styles.mark}>
            <Feather name="star" size={12} color={palette.ink} />
          </View>
          <Txt style={styles.wordmark}>aventure</Txt>
        </View>
        <Txt variant="caption" color={palette.muted}>
          aventure.world
        </Txt>
      </View>
    </View>
  );
}

function PhotoTile({ color, style }: { color: string; style?: object }) {
  return (
    <View style={[styles.tile, { backgroundColor: color }, style]}>
      {/* Faint watermark so empty fills still read as photos in the mock. */}
      <Feather name="image" size={20} color={palette.white} style={{ opacity: 0.4 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.card,
    borderRadius: 20,
    borderWidth: 0.5,
    borderColor: palette.divider,
    padding: 18,
    // soft warm lift so the card pops off the linen background
    shadowColor: palette.primary,
    shadowOpacity: 0.12,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  title: {
    fontFamily: Fonts.displayBold,
    fontSize: 26,
    lineHeight: 30,
    color: palette.ink,
  },
  crewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: palette.muted,
    marginHorizontal: 8,
  },
  collage: {
    flexDirection: 'row',
    gap: 6,
    height: 220,
  },
  tile: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.92,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 0.5,
    borderTopColor: palette.divider,
  },
  mark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  wordmark: {
    fontFamily: Fonts.display,
    fontSize: 18,
    color: palette.ink,
  },
});
