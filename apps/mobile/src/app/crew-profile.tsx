import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppHeader, AvatarRow, Button, Card, Screen, Txt } from '@/components/ui';
import { palette } from '@/constants/theme';

export default function CrewProfile() {
  const router = useRouter();
  return (
    <Screen scroll contentStyle={{ paddingBottom: 32 }}>
      <AppHeader wordmark={false} title="Crew" back />
      <View style={{ padding: 24 }}>
        <Txt variant="display" style={{ fontSize: 28 }}>Frosh Week Forever</Txt>
        <Txt variant="secondary" color={palette.muted} style={{ marginTop: 6 }}>5 members · formed Sept 2025</Txt>

        <View style={{ marginTop: 18 }}>
          <AvatarRow
            size={40}
            members={[
              { initials: 'ZM', color: palette.avA, ring: 'idle' },
              { initials: 'KA', color: palette.avB, ring: 'idle' },
              { initials: 'JP', color: palette.avC, ring: 'idle' },
              { initials: 'MA', color: palette.avD, ring: 'idle' },
              { initials: 'TO', color: palette.avGrey, ring: 'idle' },
            ]}
          />
        </View>

        <Card style={{ marginTop: 22 }}>
          <Txt variant="label" color={palette.muted}>Quest history</Txt>
          {['Vintage Arcade Crawl · May 11', 'Ramen & Records · Apr 28', 'Sunset Kayak · Apr 9'].map((q) => (
            <Txt key={q} variant="body" style={{ fontSize: 15, marginTop: 10 }}>{q}</Txt>
          ))}
        </Card>

        <Button label="Start a quest" icon="star" style={{ marginTop: 22 }} onPress={() => router.push('/quest-initiated')} />
        <Button label="Crew settings" variant="ghost" style={{ marginTop: 12 }} onPress={() => router.push('/crew-settings')} />
      </View>
    </Screen>
  );
}
