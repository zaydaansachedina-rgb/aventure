import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppHeader, Button, Screen, Txt } from '@/components/ui';
import { Fonts, lightPalette, radius } from '@/constants/theme';

const LEN = 6;

export default function JoinCrew() {
  const router = useRouter();
  const inputRef = useRef<TextInput>(null);
  const [code, setCode] = useState('');
  const complete = code.length === LEN;

  function onChange(v: string) {
    setCode(v.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, LEN));
  }

  return (
    <Screen>
      <AppHeader wordmark={false} title="Join a crew" back />
      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View>
          <Txt variant="section">Enter your crew code.</Txt>
          <Txt variant="secondary" color={lightPalette.textMuted} style={{ marginTop: 6, marginBottom: 28 }}>
            The 6-character code a friend shared with you.
          </Txt>

          {/* Boxes are presentation; a single hidden input owns the value. */}
          <Pressable style={styles.boxes} onPress={() => inputRef.current?.focus()}>
            {Array.from({ length: LEN }).map((_, i) => {
              const ch = code[i];
              const active = i === code.length;
              return (
                <View
                  key={i}
                  style={[
                    styles.box,
                    {
                      borderColor: ch || active ? lightPalette.primary : lightPalette.border,
                      borderWidth: active ? 2 : 1,
                    },
                  ]}>
                  <Txt style={styles.char}>{ch ?? ''}</Txt>
                </View>
              );
            })}
          </Pressable>

          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={onChange}
            autoFocus
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={LEN}
            style={styles.hidden}
          />

          <Txt variant="caption" color={lightPalette.textMuted} style={{ marginTop: 18 }}>
            Don’t have a code? Ask a crew member to share their invite link.
          </Txt>
        </View>

        <Button
          label="Join crew"
          onPress={() => complete && router.replace('/')}
          style={{ opacity: complete ? 1 : 0.5 }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', justifyContent: 'space-between' },
  box: {
    width: 48,
    height: 58,
    borderRadius: radius.input,
    backgroundColor: lightPalette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  char: { fontFamily: Fonts.displayBold, fontSize: 24, color: lightPalette.textPrimary },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
});
