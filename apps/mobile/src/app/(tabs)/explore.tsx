import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AppHeader, AvatarRow, Card, Screen, Txt } from '@/components/ui';
import { palette } from '@/constants/theme';

const CREWS = [
  { name: 'Night Market Crew', match: 92, shared: 'Street food · live music · photography', size: 6 },
  { name: 'Trail & Error', match: 87, shared: 'Hiking · cold plunges · brunch', size: 4 },
  { name: 'The Plot Twist', match: 81, shared: 'Board games · horror films · ramen', size: 5 },
];

export default function Explore() {
  const router = useRouter();
  return (
    <Screen>
      <AppHeader wordmark={false} title="Explore" />
      <Screen scroll contentStyle={{ padding: 20, paddingBottom: 40 }}>
        <Txt variant="secondary" color={palette.muted} style={{ marginBottom: 18 }}>
          Public crews in Toronto you’d vibe with.
        </Txt>
        {CREWS.map((c) => (
          <Pressable key={c.name} onPress={() => router.push('/public-crew-profile')}>
            <Card style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Txt variant="crew">{c.name}</Txt>
                <View style={{ backgroundColor: palette.success, borderRadius: 100, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Txt variant="caption" color={palette.white}>{c.match}% match</Txt>
                </View>
              </View>
              <Txt variant="caption" color={palette.muted} style={{ marginTop: 6 }}>
                {c.shared}
              </Txt>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                <AvatarRow
                  size={30}
                  more={`+${c.size - 3}`}
                  members={[
                    { initials: 'A', color: palette.avA, ring: 'idle' },
                    { initials: 'B', color: palette.avB, ring: 'idle' },
                    { initials: 'C', color: palette.avC, ring: 'idle' },
                  ]}
                />
                <Txt variant="caption" color={palette.muted}>{c.size} members</Txt>
              </View>
            </Card>
          </Pressable>
        ))}
      </Screen>
    </Screen>
  );
}
