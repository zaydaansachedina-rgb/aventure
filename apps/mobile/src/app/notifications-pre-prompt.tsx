import { Feather } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Txt } from '@/components/ui';
import { Fonts, lightPalette, Spacing } from '@/constants/theme';

/**
 * Pre-permission screen for push notifications.
 *
 * `expo-notifications` is installed, so "Turn on" fires the real OS dialog. It
 * only asks when the status is still undetermined: re-asking after a denial is
 * a no-op on iOS and just delays the flow.
 *
 * Still open: the push token is not registered anywhere (M61, needs the device
 * token table from M17), so a grant here is recorded by the OS but not yet used.
 */

const REASONS: { icon: keyof typeof Feather.glyphMap; title: string; body: string }[] = [
  {
    icon: 'clock',
    title: 'The waiting room',
    body: 'Quests complete on a timer. Miss the alert and the whole crew’s night can fall through.',
  },
  {
    icon: 'users',
    title: 'Crew activity',
    body: 'Know the second someone starts a quest, votes, or the plan changes.',
  },
  {
    icon: 'map-pin',
    title: 'Live quest updates',
    body: 'Your next stop and timing land the moment they’re ready.',
  },
];

export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const next = () => router.push('/privacy-confirmation');

  async function enable() {
    try {
      const { status, canAskAgain } = await Notifications.getPermissionsAsync();
      if (status === 'undetermined' && canAskAgain) {
        await Notifications.requestPermissionsAsync();
      }
    } catch {
      // Web and some simulators have no notification runtime. The flow carries
      // on either way; this screen never blocks onboarding.
    }
    next();
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Feather name="chevron-left" size={26} color={lightPalette.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.iconWrap}>
          <Feather name="bell" size={34} color={lightPalette.textPrimary} />
        </View>
        <Txt style={styles.title}>Stay in the loop</Txt>
        <Txt variant="body" color={lightPalette.textMuted} style={styles.subtitle}>
          Aventure runs on timing. Without notifications, the waiting room mechanic
          breaks and quests can’t complete.
        </Txt>

        <View style={styles.reasons}>
          {REASONS.map((r) => (
            <View key={r.title} style={styles.reasonRow}>
              <View style={styles.reasonIcon}>
                <Feather name={r.icon} size={18} color={lightPalette.textMuted} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="crew" color={lightPalette.textPrimary}>
                  {r.title}
                </Txt>
                <Txt variant="secondary" color={lightPalette.textMuted} style={{ marginTop: 2 }}>
                  {r.body}
                </Txt>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.section }]}>
        <Button label="Turn on notifications" icon="bell" onPress={enable} />
        <Pressable onPress={next} hitSlop={8} style={styles.notNow}>
          <Txt variant="button" color={lightPalette.textMuted}>
            Not now
          </Txt>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: lightPalette.background },
  topBar: { height: 44, justifyContent: 'center', paddingHorizontal: Spacing.four },
  body: { flex: 1, paddingHorizontal: Spacing.section, paddingTop: Spacing.two },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: lightPalette.border, // neutral icon disc
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.section,
  },
  title: { fontFamily: Fonts.displayBold, fontSize: 30, lineHeight: 37, color: lightPalette.textPrimary },
  subtitle: { marginTop: 10 },
  reasons: { marginTop: Spacing.five },
  reasonRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: Spacing.section },
  reasonIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: lightPalette.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  footer: { paddingHorizontal: Spacing.section },
  notNow: { alignSelf: 'center', paddingVertical: 14, marginTop: 4 },
});
