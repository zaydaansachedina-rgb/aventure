/**
 * Personality answers — read-only view of the survey responses that shape quests.
 * Reached from the Profile "Personality answers" row.
 */
import { StyleSheet, View } from 'react-native';
import { AppHeader, Card, Screen, Txt } from '@/components/ui';
import { lightPalette } from '@/constants/theme';

const SURVEY: { q: string; a: string }[] = [
  { q: 'Ideal Friday night', a: 'Out with the crew, somewhere new' },
  { q: 'Spending style', a: 'Save it up for the big nights' },
  { q: 'Group role', a: 'The hype person' },
  { q: 'Adventure appetite', a: 'Try anything once' },
];

export default function PersonalityAnswers() {
  return (
    <Screen scroll contentStyle={{ paddingBottom: 40 }}>
      <AppHeader wordmark={false} title="Personality answers" back />
      <View style={{ padding: 20 }}>
        <Txt variant="secondary" color={lightPalette.textMuted} style={{ marginBottom: 18 }}>
          Your survey shapes every quest we build for your crews.
        </Txt>
        <Card style={{ padding: 0 }}>
          {SURVEY.map((s, i) => (
            <View key={s.q} style={[styles.row, i > 0 && styles.divider]}>
              <Txt variant="caption" color={lightPalette.textMuted}>
                {s.q}
              </Txt>
              <Txt variant="body" style={{ fontSize: 15, marginTop: 3 }}>
                {s.a}
              </Txt>
            </View>
          ))}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 14 },
  divider: { borderTopWidth: 0.5, borderTopColor: lightPalette.border },
});
