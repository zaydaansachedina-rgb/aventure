import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppHeader, Button, Screen, Txt } from '@/components/ui';
import { palette, radius } from '@/constants/theme';

const TIERS = [
  { label: 'Easy', range: '$20–40', note: 'Coffee, casual eats, low-key' },
  { label: 'Standard', range: '$40–80', note: 'Dinner + an activity' },
  { label: 'Big night', range: '$80–150', note: 'The full experience' },
];

export default function Budget() {
  const router = useRouter();
  const [sel, setSel] = useState(1);
  return (
    <Screen>
      <AppHeader wordmark={false} title="Your budget" back />
      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View>
          <Txt variant="section">What feels right tonight?</Txt>
          <Txt variant="secondary" color={palette.muted} style={{ marginTop: 6, marginBottom: 22 }}>
            Private — no one sees what you pick. We pool the crew’s ranges to find options.
          </Txt>
          {TIERS.map((t, i) => {
            const active = sel === i;
            return (
              <Pressable
                key={t.label}
                onPress={() => setSel(i)}
                style={{
                  borderWidth: active ? 2 : 1,
                  borderColor: active ? palette.primary : palette.divider,
                  backgroundColor: palette.card,
                  borderRadius: radius.card,
                  padding: 18,
                  marginBottom: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                <View>
                  <Txt variant="crew">{t.label}</Txt>
                  <Txt variant="caption" color={palette.muted} style={{ marginTop: 3 }}>{t.note}</Txt>
                </View>
                <Txt variant="body" color={active ? palette.primary : palette.ink}>{t.range}</Txt>
              </Pressable>
            );
          })}
          <Txt variant="caption" color={palette.muted} style={{ marginTop: 8 }}>
            A transparent 8% Aventure service fee is added at checkout.
          </Txt>
        </View>
        <Button label="Lock in my budget" onPress={() => router.push('/quest-vote')} />
      </View>
    </Screen>
  );
}
