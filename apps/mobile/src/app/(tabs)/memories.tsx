import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';
import { AppHeader, Card, Screen, Txt } from '@/components/ui';
import { palette } from '@/constants/theme';

const MEMORIES = [
  { quest: 'Sunset Kayak & Tacos', crew: 'The Usual Suspects', date: 'May 24', rating: 5 },
  { quest: 'Vintage Arcade Crawl', crew: 'Frosh Week Forever', date: 'May 11', rating: 4 },
  { quest: 'Ramen & Records', crew: 'Sunday Run Club', date: 'Apr 28', rating: 5 },
];

export default function Memories() {
  return (
    <Screen>
      <AppHeader wordmark={false} title="Memories" />
      <Screen scroll contentStyle={{ padding: 20, paddingBottom: 40 }}>
        <Txt variant="secondary" color={palette.muted} style={{ marginBottom: 18 }}>
          Every quest your crews have finished.
        </Txt>
        {MEMORIES.map((m) => (
          <Card key={m.quest} style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Txt variant="crew">{m.quest}</Txt>
                <Txt variant="caption" color={palette.muted} style={{ marginTop: 3 }}>
                  {m.crew} · {m.date}
                </Txt>
              </View>
              <View style={{ flexDirection: 'row', gap: 2 }}>
                {Array.from({ length: m.rating }).map((_, i) => (
                  <Feather key={i} name="star" size={13} color={palette.primary} />
                ))}
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              {[palette.avA, palette.avC, palette.avD].map((c, i) => (
                <View key={i} style={{ flex: 1, height: 64, borderRadius: 10, backgroundColor: c, opacity: 0.85 }} />
              ))}
            </View>
          </Card>
        ))}
      </Screen>
    </Screen>
  );
}
