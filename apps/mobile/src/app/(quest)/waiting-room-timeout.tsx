import { Feather } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppHeader, Button, Card, Screen, Txt } from '@/components/ui';
import { duskPalette } from '@/constants/theme';
import { CREW, QUEST } from './_questSim';

/**
 * Timer hit zero before everyone paid: Stripe auto-refunds the whole crew and the
 * quest is cancelled.
 *
 * DUSK MODE (docs/build-tasks.md Task 6). This is a cancellation/failure state:
 * the dominant signal color is `danger` (icon + headline), never the accent —
 * and the CTA stays neutral. Refund status keeps `success` (money returned is
 * the good-news semantic), per the spec's color-meaning rules.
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
    <Screen mode="dusk" scroll contentStyle={{ flexGrow: 1, justifyContent: 'space-between' }}>
      {/* Designated dusk-mode screen (docs/build-tasks.md): every crossing of
          the light/dusk boundary uses this same cross-fade, both directions. */}
      <Stack.Screen options={{ animation: 'fade', contentStyle: { backgroundColor: duskPalette.background } }} />
      <AppHeader mode="dusk" wordmark={false} title="Quest cancelled" />
      <View style={{ padding: 24, alignItems: 'center' }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: 'rgba(206,122,94,0.15)', // danger tint
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 8,
            marginBottom: 22,
          }}>
          <Feather name="clock" size={30} color={duskPalette.danger} />
        </View>
        <Txt mode="dusk" variant="section" color={duskPalette.danger} style={{ textAlign: 'center' }}>Time ran out.</Txt>
        <Txt mode="dusk" variant="secondary" color={duskPalette.textMuted} style={{ textAlign: 'center', marginTop: 10, maxWidth: 320 }}>
          Not everyone paid before the window closed, so {QUEST.name} is off. No one’s out of pocket.
        </Txt>

        <Card mode="dusk" style={{ marginTop: 26, width: '100%', alignItems: 'center' }}>
          <Feather name="rotate-ccw" size={22} color={duskPalette.success} />
          <Txt mode="dusk" variant="crew" color={duskPalette.success} style={{ marginTop: 10 }}>
            Everyone refunded
          </Txt>
          <Txt mode="dusk" variant="caption" color={duskPalette.textMuted} style={{ marginTop: 4, textAlign: 'center' }}>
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
                  borderBottomColor: duskPalette.textMuted,
                }}>
                <Txt mode="dusk" variant="body" style={{ flex: 1 }}>
                  {m.name}
                  {m.isCurrentUser ? ' (you)' : ''}
                </Txt>
                {paid ? (
                  <Txt mode="dusk" variant="secondary" color={duskPalette.success}>Paid · refunding</Txt>
                ) : (
                  <Txt mode="dusk" variant="secondary" color={duskPalette.textMuted}>Didn’t pay</Txt>
                )}
              </View>
            );
          })}
        </View>
      </View>

      <View style={{ padding: 24 }}>
        {/* Neutral exit CTA — no accent on a failure-state screen. */}
        <Button mode="dusk" variant="secondary" label="Back to crew" onPress={() => router.replace('/')} />
      </View>
    </Screen>
  );
}
