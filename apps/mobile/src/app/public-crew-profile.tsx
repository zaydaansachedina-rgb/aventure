import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppHeader, AvatarRow, Button, Card, Screen, Txt } from '@/components/ui';
import { palette } from '@/constants/theme';

export default function PublicCrewProfile() {
  const router = useRouter();
  return (
    <Screen scroll contentStyle={{ paddingBottom: 32 }}>
      <AppHeader wordmark={false} title="Public crew" back />
      <View style={{ padding: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt variant="display" style={{ fontSize: 26, flex: 1 }}>Night Market Crew</Txt>
          {/* Match uses the terracotta primary everywhere (green stays for paid/success). */}
          <View style={{ backgroundColor: 'rgba(226,105,62,0.14)', borderRadius: 100, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Txt variant="caption" color={palette.primary}>92% match</Txt>
          </View>
        </View>
        <Txt variant="secondary" color={palette.muted} style={{ marginTop: 8 }}>
          You both love street food, live music & photography.
        </Txt>

        <View style={{ marginTop: 18 }}>
          <AvatarRow
            size={40}
            more="+3"
            members={[
              { initials: 'L', color: palette.avA, ring: 'idle' },
              { initials: 'M', color: palette.avB, ring: 'idle' },
              { initials: 'R', color: palette.avC, ring: 'idle' },
            ]}
          />
        </View>

        <Card style={{ marginTop: 22 }}>
          <Txt variant="label" color={palette.muted}>What they’re into</Txt>
          {['Street food crawls', 'Live music & open mics', 'Film photography walks'].map((q) => (
            <Txt key={q} variant="body" style={{ fontSize: 15, marginTop: 10 }}>• {q}</Txt>
          ))}
        </Card>

        <Button label="Ask to join" style={{ marginTop: 22 }} onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
