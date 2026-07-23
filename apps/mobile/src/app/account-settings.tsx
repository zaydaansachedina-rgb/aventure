/**
 * Account settings — the account menu reached from the Profile "Account settings"
 * row. Rows are leaf entries; sub-screens are stubbed for now.
 */
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppHeader, Card, Screen, Txt } from '@/components/ui';
import { lightPalette } from '@/constants/theme';

const SETTINGS: { icon: keyof typeof Feather.glyphMap; label: string; route: string }[] = [
  { icon: 'edit-2', label: 'Edit profile', route: '/edit-profile' },
  { icon: 'bell', label: 'Notifications', route: '/notification-settings' },
  { icon: 'lock', label: 'Privacy & data', route: '/privacy-data' },
  { icon: 'credit-card', label: 'Payment methods', route: '/payment-methods' },
];

export default function AccountSettings() {
  const router = useRouter();
  return (
    <Screen scroll contentStyle={{ paddingBottom: 40 }}>
      <AppHeader wordmark={false} title="Account settings" back />
      <View style={{ padding: 20 }}>
        <Card style={{ padding: 0 }}>
          {SETTINGS.map((s, i) => (
            <Pressable
              key={s.label}
              style={[styles.row, i > 0 && styles.divider]}
              onPress={() => router.push(s.route as never)}>
              <Feather name={s.icon} size={18} color={lightPalette.textMuted} style={{ marginRight: 14 }} />
              <Txt variant="body" style={{ flex: 1, fontSize: 15 }}>
                {s.label}
              </Txt>
              <Feather name="chevron-right" size={18} color={lightPalette.textMuted} />
            </Pressable>
          ))}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16 },
  divider: { borderTopWidth: 0.5, borderTopColor: lightPalette.border },
});
