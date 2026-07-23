import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Txt } from '@/components/ui';
import { Fonts, lightPalette, radius, Spacing } from '@/constants/theme';

/**
 * Privacy confirmation — two checkboxes, not a wall of legal text. Both must be
 * ticked before continuing into the survey. Links open the hosted documents.
 */

function Checkbox({ checked }: { checked: boolean }) {
  return (
    <View style={[styles.box, checked && styles.boxChecked]}>
      {checked && <Feather name="check" size={16} color={lightPalette.onAccent} />}
    </View>
  );
}

function ConsentRow({
  checked,
  onToggle,
  prefix,
  linkLabel,
  url,
}: {
  checked: boolean;
  onToggle: () => void;
  prefix: string;
  linkLabel: string;
  url: string;
}) {
  return (
    <Pressable onPress={onToggle} style={styles.row}>
      <Checkbox checked={checked} />
      <Txt variant="body" color={lightPalette.textPrimary} style={styles.rowText}>
        {prefix}
        <Txt variant="body" color={lightPalette.textPrimary} style={styles.link}>
          {linkLabel}
        </Txt>
      </Txt>
      <Pressable onPress={() => Linking.openURL(url)} hitSlop={10} style={styles.openLink}>
        <Feather name="external-link" size={16} color={lightPalette.textPrimary} />
      </Pressable>
    </Pressable>
  );
}

export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [privacy, setPrivacy] = useState(false);
  const [terms, setTerms] = useState(false);
  const valid = privacy && terms;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Feather name="chevron-left" size={26} color={lightPalette.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <Txt style={styles.title}>One quick agreement</Txt>
        <Txt variant="body" color={lightPalette.textMuted} style={styles.subtitle}>
          The short version: we keep your data private and only use it to plan better
          quests. Tick both to continue.
        </Txt>

        <View style={styles.card}>
          <ConsentRow
            checked={privacy}
            onToggle={() => setPrivacy((v) => !v)}
            prefix="I’ve read the "
            linkLabel="Privacy Policy"
            url="https://aventure.world/privacy"
          />
          <View style={styles.divider} />
          <ConsentRow
            checked={terms}
            onToggle={() => setTerms((v) => !v)}
            prefix="I agree to the "
            linkLabel="Terms of Service"
            url="https://aventure.world/terms"
          />
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.section }]}>
        <Button
          label="Agree & continue"
          onPress={valid ? () => router.push('/survey-intro') : undefined}
          style={!valid ? { opacity: 0.45 } : undefined}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: lightPalette.background },
  topBar: { height: 44, justifyContent: 'center', paddingHorizontal: Spacing.four },
  body: { flex: 1, paddingHorizontal: Spacing.section, paddingTop: Spacing.two },
  title: { fontFamily: Fonts.displayBold, fontSize: 30, lineHeight: 37, color: lightPalette.textPrimary },
  subtitle: { marginTop: 10, marginBottom: Spacing.five },
  card: {
    backgroundColor: lightPalette.surface,
    borderWidth: 0.5,
    borderColor: lightPalette.border,
    borderRadius: radius.card,
    paddingHorizontal: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18 },
  rowText: { flex: 1, marginLeft: 14 },
  link: { fontFamily: Fonts.bodyMedium },
  openLink: { paddingLeft: 10 },
  divider: { height: 1, backgroundColor: lightPalette.border },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: lightPalette.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: lightPalette.primary, borderColor: lightPalette.primary },
  footer: { paddingHorizontal: Spacing.section },
});
