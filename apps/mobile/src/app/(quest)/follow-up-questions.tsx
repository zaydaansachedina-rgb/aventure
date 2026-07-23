import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppHeader, Button, Screen, SectionLabel, Txt } from '@/components/ui';
import { lightPalette, radius } from '@/constants/theme';

/**
 * Follow-up questions only trigger for certain quest types (e.g. a dinner needs
 * dietary info; an activity might need sizing or accessibility). Answers are
 * PRIVATE to each member — the crew never sees them, they only shape the booking.
 * TODO: which question groups show is decided by the chosen quest's `tags` from
 * the booking pipeline; hard-coded here for the dinner+activity demo.
 */
const GROUPS: { key: string; label: string; options: string[] }[] = [
  {
    key: 'dietary',
    label: 'Dietary needs',
    options: ['No restrictions', 'Vegetarian', 'Vegan', 'Halal', 'Gluten-free', 'Nut allergy'],
  },
  {
    key: 'accessibility',
    label: 'Accessibility',
    options: ['None', 'Step-free access', 'Seating required', 'Quiet space'],
  },
  {
    key: 'sizing',
    label: 'Activity sizing',
    options: ['S', 'M', 'L', 'XL'],
  },
];

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        borderWidth: active ? 2 : 1,
        borderColor: active ? lightPalette.primary : lightPalette.border,
        backgroundColor: active ? lightPalette.primary : lightPalette.surface,
        borderRadius: radius.pill,
        paddingHorizontal: 16,
        paddingVertical: 9,
        marginRight: 8,
        marginBottom: 10,
      }}>
      <Txt variant="secondary" color={active ? lightPalette.onAccent : lightPalette.textMuted}>
        {label}
      </Txt>
    </Pressable>
  );
}

export default function FollowUpQuestions() {
  const router = useRouter();
  // Each group is single-select for the demo; multi-select would just be a Set.
  const [answers, setAnswers] = useState<Record<string, string>>({});

  return (
    <Screen scroll contentStyle={{ paddingBottom: 24 }}>
      <AppHeader wordmark={false} title="A few details" back />
      <View style={{ padding: 24 }}>
        <Txt variant="section">Just for you.</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 24 }}>
          <Feather name="lock" size={13} color={lightPalette.textMuted} />
          <Txt variant="secondary" color={lightPalette.textMuted} style={{ marginLeft: 6, flex: 1 }}>
            Private to you. The crew never sees this. It only helps us book the right thing.
          </Txt>
        </View>

        {GROUPS.map((g) => (
          <View key={g.key} style={{ marginBottom: 22 }}>
            <SectionLabel>{g.label}</SectionLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {g.options.map((opt) => (
                <Chip
                  key={opt}
                  label={opt}
                  active={answers[g.key] === opt}
                  onPress={() => setAnswers((a) => ({ ...a, [g.key]: opt }))}
                />
              ))}
            </View>
          </View>
        ))}

        <Button label="Submit & continue" onPress={() => router.push('/waiting-room')} />
      </View>
    </Screen>
  );
}
