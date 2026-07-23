/**
 * Privacy & data — short, human-readable sections instead of a legalese wall:
 * what data is used, download my data, and a destructive delete-account action.
 * Delete is confirm-only (an Alert) and intentionally NOT wired to a backend.
 */
import { Feather } from '@expo/vector-icons';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { AppHeader, Card, Screen, Txt } from '@/components/ui';
import { lightPalette } from '@/constants/theme';

const USES = [
  'Your survey answers, to match you with crews and plan quests you’ll like.',
  'Crew and quest activity, to keep your nights and chats in sync.',
  'City and rough location, to suggest places near you.',
];

export default function PrivacyData() {
  const confirmDownload = () =>
    Alert.alert('Download my data', 'We’ll email you a copy of your data. This can take up to 48 hours.', [
      { text: 'Not now', style: 'cancel' },
      { text: 'Request copy' },
    ]);

  const confirmDelete = () =>
    Alert.alert(
      'Delete account',
      'This permanently deletes your profile, crews, and memories. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete account', style: 'destructive' }, // not wired — stub only
      ],
    );

  return (
    <Screen>
      <AppHeader wordmark={false} title="Privacy & data" back />
      <Screen scroll contentStyle={{ padding: 20, paddingBottom: 40 }}>
        <Txt variant="label" color={lightPalette.textMuted} style={{ marginBottom: 12 }}>WHAT WE USE</Txt>
        <Card>
          {USES.map((u, i) => (
            <View key={u} style={[styles.useRow, i > 0 && { marginTop: 12 }]}>
              <Feather name="check" size={15} color={lightPalette.success} style={{ marginTop: 3, marginRight: 10 }} />
              <Txt variant="secondary" style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>{u}</Txt>
            </View>
          ))}
        </Card>

        <Txt variant="label" color={lightPalette.textMuted} style={{ marginTop: 26, marginBottom: 12 }}>YOUR DATA</Txt>
        <Card style={{ padding: 0 }}>
          <Pressable style={styles.actionRow} onPress={confirmDownload}>
            <Feather name="download" size={18} color={lightPalette.textMuted} style={{ marginRight: 14 }} />
            <Txt variant="body" style={{ flex: 1, fontSize: 15 }}>Download my data</Txt>
            <Feather name="chevron-right" size={18} color={lightPalette.textMuted} />
          </Pressable>
        </Card>

        {/* Destructive, confirm-only. Provider/backend deletion is not wired. */}
        <Pressable style={styles.deleteRow} onPress={confirmDelete}>
          <Feather name="trash-2" size={18} color={lightPalette.danger} style={{ marginRight: 10 }} />
          <Txt variant="body" color={lightPalette.danger} style={{ fontSize: 15 }}>
            Delete account
          </Txt>
        </Pressable>
      </Screen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  useRow: { flexDirection: 'row', alignItems: 'flex-start' },
  actionRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16 },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(232,85,127,0.4)',
  },
});
