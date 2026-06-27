import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppHeader, Button, Card, Screen, Txt } from '@/components/ui';
import { palette } from '@/constants/theme';

const STOPS = ['Cocktails at The Cloak Bar', 'Dinner at Gusto 101', 'Late-night arcade'];

export default function QuestReveal() {
  const router = useRouter();
  return (
    <Screen scroll contentStyle={{ paddingBottom: 32 }}>
      <AppHeader wordmark={false} title="Tonight" back />
      <View style={{ padding: 24 }}>
        <Txt variant="label" color={palette.primary}>Your quest is ready</Txt>
        <Txt variant="display" style={{ marginTop: 10 }}>Speakeasy & Late-Night Eats</Txt>
        <Txt variant="body" color={palette.muted} style={{ marginTop: 10 }}>
          3 stops · Distillery District · starts 8:00 PM. Everything’s booked and paid — just show up.
        </Txt>

        <View style={{ marginTop: 24 }}>
          {STOPS.map((s, i) => (
            <Card key={s} style={{ marginBottom: 12, flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={{
                  width: 32, height: 32, borderRadius: 16, backgroundColor: palette.secondary,
                  alignItems: 'center', justifyContent: 'center', marginRight: 14,
                }}>
                <Txt variant="caption" color={palette.white}>{i + 1}</Txt>
              </View>
              <Txt variant="crew" style={{ flex: 1, fontSize: 15 }}>{s}</Txt>
            </Card>
          ))}
        </View>

        <Button label="Open command centre" icon="navigation" onPress={() => router.push('/quest-command')} style={{ marginTop: 12 }} />
      </View>
    </Screen>
  );
}
