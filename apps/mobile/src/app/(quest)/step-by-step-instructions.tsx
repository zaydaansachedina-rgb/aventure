import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppHeader, Button, Card, Screen, StatusPill, Txt } from '@/components/ui';
import { Fonts, lightPalette } from '@/constants/theme';

/**
 * Step-by-step instructions — the detail view for the *current* stop. Everything
 * the crew needs to walk in confidently: how to get in, the reservation on file,
 * and a couple of "good to know" notes. Reached from the command centre's Now tab.
 */

const STEPS = [
  'Head to 49 Tank House Lane, the unmarked door beside the coffee roaster.',
  'Pull the third book on the shelf to your right. The wall opens.',
  'Tell the host you’re with the Aventure table. They’re expecting all 6 of you.',
  'Your first round is already covered, so order whatever you like.',
];

const GOOD_TO_KNOW = [
  { icon: 'clock' as const, label: 'Table held until', value: '8:20 PM' },
  { icon: 'user' as const, label: 'Dress code', value: 'Smart casual' },
  { icon: 'credit-card' as const, label: 'First round', value: 'On the house' },
];

export default function StepByStepInstructions() {
  const router = useRouter();
  return (
    <Screen scroll contentStyle={{ paddingBottom: 36 }}>
      <AppHeader wordmark={false} title="The Cloak Bar" back />

      <View style={{ padding: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt variant="label" color={lightPalette.textMuted}>
            Stop 1 of 3
          </Txt>
          <StatusPill kind="waiting" label="Now" />
        </View>
        <Txt variant="section" style={{ marginTop: 10 }}>
          Cocktails at The Cloak Bar
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <Feather name="map-pin" size={15} color={lightPalette.textMuted} style={{ marginRight: 6 }} />
          <Txt variant="secondary" color={lightPalette.textMuted}>
            49 Tank House Lane · 8:00 PM
          </Txt>
        </View>

        {/* how to get in */}
        <Txt variant="label" color={lightPalette.textMuted} style={{ marginTop: 26, marginBottom: 14 }}>
          How to get in
        </Txt>
        {STEPS.map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', marginBottom: 16 }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: lightPalette.border,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 14,
              }}>
              <Txt variant="caption" color={lightPalette.textPrimary} style={{ fontFamily: Fonts.bodyBold }}>
                {i + 1}
              </Txt>
            </View>
            <Txt variant="body" style={{ flex: 1, lineHeight: 23 }}>
              {s}
            </Txt>
          </View>
        ))}

        {/* reservation */}
        <Card style={{ marginTop: 10 }}>
          <Txt variant="label" color={lightPalette.textMuted}>
            Reservation
          </Txt>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
            <View>
              <Txt variant="secondary" color={lightPalette.textMuted}>
                Party
              </Txt>
              <Txt variant="body" style={{ marginTop: 4 }}>
                Table for 6
              </Txt>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Txt variant="secondary" color={lightPalette.textMuted}>
                Confirmation
              </Txt>
              <Txt variant="body" style={{ marginTop: 4, fontFamily: Fonts.bodyBold }}>
                #AVTR-4821
              </Txt>
            </View>
          </View>
        </Card>

        {/* good to know */}
        <Txt variant="label" color={lightPalette.textMuted} style={{ marginTop: 26, marginBottom: 14 }}>
          Good to know
        </Txt>
        <Card>
          {GOOD_TO_KNOW.map((g, i) => (
            <View
              key={g.label}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                borderTopWidth: i === 0 ? 0 : 0.5,
                borderTopColor: lightPalette.border,
              }}>
              <Feather name={g.icon} size={17} color={lightPalette.textMuted} style={{ marginRight: 12 }} />
              <Txt variant="body" style={{ flex: 1 }}>
                {g.label}
              </Txt>
              <Txt variant="body" color={lightPalette.textMuted}>
                {g.value}
              </Txt>
            </View>
          ))}
        </Card>

        <Button
          label="Navigate here"
          icon="navigation"
          height={56}
          style={{ marginTop: 24 }}
          onPress={() => router.push('/between-stops')}
        />
      </View>
    </Screen>
  );
}
