import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppHeader, AvatarRow, Button, Card, Screen, Txt } from '@/components/ui';
import { palette } from '@/constants/theme';

export default function WaitingRoom() {
  const router = useRouter();
  return (
    <Screen>
      <AppHeader wordmark={false} title="Waiting room" back />
      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <View style={{ alignItems: 'center' }}>
            <Txt variant="label" color={palette.muted}>Time left to pay</Txt>
            <Txt variant="display" style={{ fontSize: 44, marginTop: 6 }}>18:42:09</Txt>
          </View>

          <Card style={{ marginTop: 32, alignItems: 'center' }}>
            <Txt variant="crew">Speakeasy & Late-Night Eats</Txt>
            <Txt variant="caption" color={palette.muted} style={{ marginTop: 4, marginBottom: 18 }}>
              $72 each · refunded in full if the crew doesn’t complete
            </Txt>
            <AvatarRow
              size={40}
              members={[
                { initials: '✓', color: palette.success, ring: 'paid' },
                { initials: '✓', color: palette.success, ring: 'paid' },
                { initials: '✓', color: palette.success, ring: 'paid' },
                { initials: 'MA', color: palette.avGrey, ring: 'idle' },
                { initials: 'TO', color: palette.avGrey, ring: 'idle' },
              ]}
            />
            <Txt variant="secondary" color={palette.muted} style={{ marginTop: 16 }}>
              3 of 5 paid
            </Txt>
          </Card>
        </View>
        <Button label="Pay my share · $72" onPress={() => router.push('/ai-booking')} />
      </View>
    </Screen>
  );
}
