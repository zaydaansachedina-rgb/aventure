import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { AppHeader, Button, Screen, Txt } from '@/components/ui';
import { Fonts, palette, radius } from '@/constants/theme';

export default function CreateCrew() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  return (
    <Screen>
      <AppHeader wordmark={false} title="Create a crew" back />
      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View>
          <Txt variant="label" color={palette.muted}>Crew name</Txt>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="The Usual Suspects"
            placeholderTextColor={palette.muted}
            style={{
              marginTop: 8,
              height: 50,
              borderWidth: 1,
              borderColor: palette.divider,
              borderRadius: radius.input,
              backgroundColor: palette.card,
              paddingHorizontal: 16,
              fontFamily: Fonts.body,
              fontSize: 16,
              color: palette.ink,
              marginTop: 8,
              marginBottom: 22,
            }}
          />

          <Txt variant="label" color={palette.muted}>Who can join</Txt>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
            {[
              { k: false, t: 'Private', d: 'Invite only' },
              { k: true, t: 'Public', d: 'Discoverable' },
            ].map((o) => {
              const active = isPublic === o.k;
              return (
                <Pressable
                  key={o.t}
                  onPress={() => setIsPublic(o.k)}
                  style={{
                    flex: 1,
                    borderWidth: active ? 2 : 1,
                    borderColor: active ? palette.primary : palette.divider,
                    backgroundColor: palette.card,
                    borderRadius: radius.card,
                    padding: 16,
                  }}>
                  <Txt variant="crew" style={{ fontSize: 15 }}>{o.t}</Txt>
                  <Txt variant="caption" color={palette.muted} style={{ marginTop: 3 }}>{o.d}</Txt>
                </Pressable>
              );
            })}
          </View>

          <Txt variant="caption" color={palette.muted} style={{ marginTop: 22 }}>
            Crews can have 2–20 members. You’ll be the Crew Leader.
          </Txt>
        </View>
        <Button label="Create crew" onPress={() => router.push('/invite-screen')} />
      </View>
    </Screen>
  );
}
