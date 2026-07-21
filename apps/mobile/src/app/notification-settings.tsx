/**
 * Notifications — labelled toggle rows over native switches. State lives in the
 * settings store, so the switches reflect their stored values on re-entry
 * (sections 6 + 7 + 8).
 */
import { StyleSheet, Switch, View } from 'react-native';
import { AppHeader, Card, Screen, Txt } from '@/components/ui';
import { palette } from '@/constants/theme';
import { useSettings, type NotificationPrefs } from '@/data/settings';

const ROWS: { key: keyof NotificationPrefs; label: string; hint: string }[] = [
  { key: 'questUpdates', label: 'Quest updates', hint: 'Reveals, meetup times, and stop changes' },
  { key: 'crewChat', label: 'Crew chat', hint: 'New messages from your crews' },
  { key: 'paymentReminders', label: 'Payment reminders', hint: 'When a quest is waiting on your share' },
  { key: 'marketing', label: 'Marketing', hint: 'Occasional news and offers' },
];

export default function NotificationSettings() {
  const { notifications, toggleNotification } = useSettings();

  return (
    <Screen>
      <AppHeader wordmark={false} title="Notifications" back />
      <Screen scroll contentStyle={{ padding: 20, paddingBottom: 40 }}>
        <Card style={{ padding: 0 }}>
          {ROWS.map((r, i) => (
            <View key={r.key} style={[styles.row, i > 0 && styles.divider]}>
              <View style={{ flex: 1, marginRight: 14 }}>
                <Txt variant="body" style={{ fontSize: 15 }}>{r.label}</Txt>
                <Txt variant="caption" color={palette.muted} style={{ marginTop: 3 }}>{r.hint}</Txt>
              </View>
              <Switch
                value={notifications[r.key]}
                onValueChange={() => toggleNotification(r.key)}
                trackColor={{ true: palette.primary, false: palette.divider }}
                thumbColor={palette.white}
                ios_backgroundColor={palette.divider}
              />
            </View>
          ))}
        </Card>
      </Screen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16 },
  divider: { borderTopWidth: 0.5, borderTopColor: palette.divider },
});
