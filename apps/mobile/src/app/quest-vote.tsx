import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppHeader, Button, Screen, Txt } from '@/components/ui';
import { palette, radius } from '@/constants/theme';

const OPTIONS = [
  { name: 'Ramen & Records', price: '$46', votes: 1 },
  { name: 'Speakeasy & Late-Night Eats', price: '$72', votes: 3 },
  { name: 'Rooftop Mini-Golf + Tacos', price: '$58', votes: 1 },
];

export default function QuestVote() {
  const router = useRouter();
  const [voted, setVoted] = useState(1);
  return (
    <Screen>
      <AppHeader wordmark={false} title="Vote" back />
      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View>
          <Txt variant="section">Pick tonight’s quest.</Txt>
          <Txt variant="secondary" color={palette.muted} style={{ marginTop: 6, marginBottom: 22 }}>
            Real-time · majority wins · ties go to the cheaper option.
          </Txt>
          {OPTIONS.map((o, i) => {
            const active = voted === i;
            return (
              <Pressable
                key={o.name}
                onPress={() => setVoted(i)}
                style={{
                  borderWidth: active ? 2 : 1,
                  borderColor: active ? palette.primary : palette.divider,
                  backgroundColor: palette.card,
                  borderRadius: radius.card,
                  padding: 18,
                  marginBottom: 12,
                }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Txt variant="crew" style={{ flex: 1 }}>{o.name}</Txt>
                  <Txt variant="body">{o.price}</Txt>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
                  <View style={{ flex: 1, height: 6, borderRadius: 100, backgroundColor: palette.divider, overflow: 'hidden' }}>
                    <View style={{ height: '100%', width: `${(o.votes / 5) * 100}%`, backgroundColor: active ? palette.primary : palette.success, borderRadius: 100 }} />
                  </View>
                  <Txt variant="caption" color={palette.muted} style={{ marginLeft: 10 }}>
                    {o.votes + (active && voted === i && i !== 1 ? 0 : 0)} / 5
                  </Txt>
                </View>
              </Pressable>
            );
          })}
        </View>
        <Button label="Confirm vote" onPress={() => router.push('/waiting-room')} />
      </View>
    </Screen>
  );
}
