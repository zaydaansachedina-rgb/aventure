import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppHeader, AvatarRow, Button, Screen, Txt } from '@/components/ui';
import { palette } from '@/constants/theme';

export default function QuestInitiated() {
  const router = useRouter();
  return (
    <Screen>
      <AppHeader wordmark={false} title="New quest" back />
      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: 96, height: 96, borderRadius: 48, backgroundColor: palette.primary,
              alignItems: 'center', justifyContent: 'center', marginBottom: 24,
            }}>
            <Txt variant="display" color={palette.ink}>★</Txt>
          </View>
          <Txt variant="display" style={{ textAlign: 'center' }}>A quest is brewing.</Txt>
          <Txt variant="body" color={palette.muted} style={{ textAlign: 'center', marginTop: 12, maxWidth: 300 }}>
            Everyone in The Usual Suspects just got a notification. Pick your budget and the crew votes — no group-chat chaos.
          </Txt>
          <View style={{ marginTop: 28 }}>
            <AvatarRow
              size={38}
              more="+2"
              members={[
                { initials: 'ZM', color: palette.avA, ring: 'active' },
                { initials: 'KA', color: palette.avB, ring: 'active' },
                { initials: 'JP', color: palette.avC, ring: 'active' },
                { initials: 'RS', color: palette.avD, ring: 'active' },
              ]}
            />
          </View>
        </View>
        <Button label="Choose your budget" icon="arrow-right" onPress={() => router.push('/budget')} />
      </View>
    </Screen>
  );
}
