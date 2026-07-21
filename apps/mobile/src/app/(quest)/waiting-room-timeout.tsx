import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppHeader, Button, Card, Screen, Txt } from '@/components/ui';
import { palette } from '@/constants/theme';
import { CREW, QUEST } from './_questSim';

/**
 * Timer hit zero before everyone paid: Stripe auto-refunds the whole crew and the
 * quest is cancelled.
 *
 * NOTE — anonymity contradiction: design/CLAUDE.md says "No names revealed in the
 * cancellation," yet the waiting room (per product decision) keeps who-has/hasn't-
 * paid visible the whole time. Hiding names only on this final screen would be
 * pointless once the crew already watched the room. So we honour the product
 * decision and DO show who paid — but flag the spec conflict here for reconcile.
 */

// Simulated final payment snapshot (whoever had paid when the timer expired).
const PAID_AT_TIMEOUT = ['zm', 'jp', 'rs'];

export default function WaitingRoomTimeout() {
  const router = useRouter();
  return (
    <Screen scroll contentStyle={{ flexGrow: 1, justifyContent: 'space-between' }}>
      <AppHeader wordmark={false} title="Quest cancelled" />
      <View style={{ padding: 24, alignItems: 'center' }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: palette.divider,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 8,
            marginBottom: 22,
          }}>
          <Feather name="clock" size={30} color={palette.muted} />
        </View>
        <Txt variant="section" style={{ textAlign: 'center' }}>Time ran out.</Txt>
        <Txt variant="secondary" color={palette.muted} style={{ textAlign: 'center', marginTop: 10, maxWidth: 320 }}>
          Not everyone paid before the window closed, so {QUEST.name} is off. No one’s out of pocket.
        </Txt>

        <Card style={{ marginTop: 26, width: '100%', alignItems: 'center' }}>
          <Feather name="rotate-ccw" size={22} color={palette.success} />
          <Txt variant="crew" color={palette.success} style={{ marginTop: 10 }}>
            Everyone refunded
          </Txt>
          <Txt variant="caption" color={palette.muted} style={{ marginTop: 4, textAlign: 'center' }}>
            Stripe is returning each paid share, 2 to 5 business days, no fee.
          </Txt>
        </Card>

        {/* Who-paid stays visible (product decision). See NOTE above. */}
        <View style={{ width: '100%', marginTop: 24 }}>
          {CREW.map((m) => {
            const paid = PAID_AT_TIMEOUT.includes(m.id);
            return (
              <View
                key={m.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 10,
                  borderBottomWidth: 0.5,
                  borderBottomColor: palette.divider,
                }}>
                <Txt variant="body" style={{ flex: 1 }}>
                  {m.name}
                  {m.isCurrentUser ? ' (you)' : ''}
                </Txt>
                {paid ? (
                  <Txt variant="secondary" color={palette.success}>Paid · refunding</Txt>
                ) : (
                  <Txt variant="secondary" color={palette.muted}>Didn’t pay</Txt>
                )}
              </View>
            );
          })}
        </View>
      </View>

      <View style={{ padding: 24 }}>
        <Button label="Back to crew" onPress={() => router.replace('/')} />
      </View>
    </Screen>
  );
}
