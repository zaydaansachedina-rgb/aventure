/**
 * Quest history / Memories — every finished quest across the user's crews. Each
 * card is tappable and opens that quest's recap. Reached from the Profile "Quest
 * history" row and the "Memories" stat. (The standalone Memories tab was folded
 * into Profile; this is its home now.)
 */
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppHeader, Card, Screen, Txt } from '@/components/ui';
import { lightPalette } from '@/constants/theme';

const MEMORIES: { quest: string; crew: string; date: string; rating: number }[] = [
  { quest: 'Sunset Kayak & Tacos', crew: 'The Usual Suspects', date: 'May 24', rating: 5 },
  { quest: 'Rooftop Cinema', crew: 'The Usual Suspects', date: 'May 3', rating: 4 },
  { quest: 'Vintage Arcade Crawl', crew: 'Frosh Week Forever', date: 'May 11', rating: 4 },
  { quest: 'Ramen & Records', crew: 'Sunday Run Club', date: 'Apr 28', rating: 5 },
  { quest: 'Harbour Night Swim', crew: 'The Usual Suspects', date: 'Apr 15', rating: 5 },
];

/**
 * Warm-toned photo placeholders — a subtle amber / sage / warm-linen gradient
 * with a faint image glyph, on-theme for Golden Hour. Replaces the old flat
 * primary-color blocks that read as broken images on the light canvas.
 */
const PLACEHOLDER_TILES: [string, string][] = [
  ['#EBD3B8', '#D9B892'], // warm amber
  ['#CBD5BF', '#AFC0A0'], // soft sage
  [lightPalette.background, lightPalette.border], // pale warm fade
];

function MemoryTile({ colors }: { colors: [string, string] }) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tile}>
      <Feather name="image" size={18} color="rgba(42,37,33,0.28)" />
    </LinearGradient>
  );
}

export default function QuestHistory() {
  const router = useRouter();
  return (
    <Screen>
      <AppHeader wordmark={false} title="Memories" back />
      <Screen scroll contentStyle={{ padding: 20, paddingBottom: 40 }}>
        <Txt variant="secondary" color={lightPalette.textMuted} style={{ marginBottom: 18 }}>
          Every quest your crews have finished. Tap one to relive it.
        </Txt>
        {MEMORIES.map((m) => (
          <Pressable key={m.quest + m.date} onPress={() => router.push('/memory-and-recap')}>
            <Card style={{ marginBottom: 12 }}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Txt variant="crew">{m.quest}</Txt>
                  <Txt variant="caption" color={lightPalette.textMuted} style={{ marginTop: 3 }}>
                    {m.crew} · {m.date}
                  </Txt>
                </View>
                <View style={styles.stars}>
                  {Array.from({ length: m.rating }).map((_, i) => (
                    <Feather key={i} name="star" size={13} color={lightPalette.textPrimary} />
                  ))}
                </View>
              </View>
              <View style={styles.collage}>
                {PLACEHOLDER_TILES.map((colors, i) => (
                  <MemoryTile key={i} colors={colors} />
                ))}
              </View>
            </Card>
          </Pressable>
        ))}
      </Screen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  stars: { flexDirection: 'row', gap: 2, marginLeft: 10 },
  collage: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tile: { flex: 1, height: 64, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
