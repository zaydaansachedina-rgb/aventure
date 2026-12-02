import { Feather } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { AppHeader, Button, Screen, Txt } from '@/components/ui';
import { Fonts, lightPalette, radius } from '@/constants/theme';

const CREW = 'The Usual Suspects';
const CODE = 'A7K2Q9';
const LINK = 'aventure.world/j/A7K2Q9';

export default function InviteScreen() {
  const router = useRouter();
  const [copied, setCopied] = useState<null | 'code' | 'link'>(null);

  // Copies for real via expo-clipboard (M30). The check mark only appears once
  // the write has resolved, so a failed copy never claims success.
  async function copy(which: 'code' | 'link') {
    try {
      await Clipboard.setStringAsync(which === 'code' ? CODE : `https://${LINK}`);
    } catch {
      return;
    }
    setCopied(which);
    setTimeout(() => setCopied((c) => (c === which ? null : c)), 1600);
  }

  async function onShare() {
    try {
      await Share.share({
        message: `Join my crew "${CREW}" on Aventure. Use code ${CODE} or tap ${LINK}`,
      });
    } catch {
      // user dismissed the share sheet — no-op
    }
  }

  return (
    <Screen>
      <AppHeader wordmark={false} title="Invite your crew" back />
      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View>
          <Txt variant="section">Your crew is ready.</Txt>
          <Txt variant="secondary" color={lightPalette.textMuted} style={{ marginTop: 6 }}>
            {`Share this code or link so friends can join “${CREW}”.`}
          </Txt>

          {/* 6-character code */}
          <Txt variant="label" color={lightPalette.textMuted} style={{ marginTop: 28 }}>Crew code</Txt>
          <View style={styles.codeRow}>
            {CODE.split('').map((ch, i) => (
              <View key={i} style={styles.codeBox}>
                <Txt style={styles.codeChar}>{ch}</Txt>
              </View>
            ))}
          </View>
          <CopyRow
            label={copied === 'code' ? 'Code copied' : 'Copy code'}
            done={copied === 'code'}
            onPress={() => copy('code')}
          />

          {/* shareable link */}
          <Txt variant="label" color={lightPalette.textMuted} style={{ marginTop: 26 }}>Invite link</Txt>
          <Pressable style={styles.linkRow} onPress={() => copy('link')}>
            <Feather name="link" size={16} color={lightPalette.textMuted} />
            <Txt variant="body" style={{ flex: 1, marginLeft: 10, fontSize: 15 }}>{LINK}</Txt>
            <Feather
              name={copied === 'link' ? 'check' : 'copy'}
              size={18}
              color={copied === 'link' ? lightPalette.success : lightPalette.textMuted}
            />
          </Pressable>
        </View>

        <View style={{ gap: 12 }}>
          <Button label="Share invite" icon="share-2" onPress={onShare} />
          <Button label="Go to crew" variant="ghost" onPress={() => router.replace('/')} />
        </View>
      </View>
    </Screen>
  );
}

function CopyRow({ label, done, onPress }: { label: string; done: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.copyBtn} hitSlop={8}>
      <Feather name={done ? 'check' : 'copy'} size={16} color={done ? lightPalette.success : lightPalette.textPrimary} />
      <Txt variant="button" color={done ? lightPalette.success : lightPalette.textPrimary} style={{ marginLeft: 8 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  codeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  codeBox: {
    width: 48,
    height: 58,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: lightPalette.primary,
    backgroundColor: lightPalette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeChar: { fontFamily: Fonts.displayBold, fontSize: 24 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: 14,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    height: 50,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: lightPalette.border,
    backgroundColor: lightPalette.surface,
    paddingHorizontal: 16,
  },
});
