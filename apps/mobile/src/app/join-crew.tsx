import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AppHeader, Button, Screen, Txt } from '@/components/ui';
import { Fonts, palette } from '@/constants/theme';

export default function JoinCrew() {
  const router = useRouter();
  const [code] = useState('A7K2'.split(''));
  return (
    <Screen>
      <AppHeader wordmark={false} title="Join a crew" back />
      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View>
          <Txt variant="section">Enter your crew code.</Txt>
          <Txt variant="secondary" color={palette.muted} style={{ marginTop: 6, marginBottom: 28 }}>
            The 6-character code a friend shared with you.
          </Txt>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <View
                key={i}
                style={{
                  width: 48,
                  height: 58,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: code[i] ? palette.primary : palette.divider,
                  backgroundColor: palette.card,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Txt style={{ fontFamily: Fonts.displayBold, fontSize: 24, color: palette.ink }}>
                  {code[i] ?? ''}
                </Txt>
              </View>
            ))}
          </View>
        </View>
        <Button label="Join crew" onPress={() => router.replace('/')} />
      </View>
    </Screen>
  );
}
