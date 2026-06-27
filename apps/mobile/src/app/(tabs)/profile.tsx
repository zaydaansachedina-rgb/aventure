import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AppHeader, Card, Screen, Txt } from '@/components/ui';
import { Fonts, palette } from '@/constants/theme';

const ROWS: { icon: keyof typeof Feather.glyphMap; label: string; route?: string }[] = [
  { icon: 'list', label: 'Personality answers' },
  { icon: 'clock', label: 'Quest history' },
  { icon: 'bookmark', label: 'My bucket list', route: '/bucket-lists' },
  { icon: 'settings', label: 'Account settings' },
];

export default function Profile() {
  const router = useRouter();
  return (
    <Screen>
      <AppHeader wordmark={false} title="Profile" />
      <Screen scroll contentStyle={{ padding: 20, paddingBottom: 40 }}>
        <View style={{ alignItems: 'center', marginVertical: 14 }}>
          <View
            style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              backgroundColor: palette.avA,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Txt style={{ fontFamily: Fonts.bodyBold, fontSize: 30, color: palette.white }}>Z</Txt>
          </View>
          <Txt variant="section" style={{ marginTop: 12 }}>Zaydaan</Txt>
          <Txt variant="secondary" color={palette.muted}>22 · Toronto</Txt>
        </View>

        <Card style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 }}>
          {[
            ['12', 'Quests'],
            ['3', 'Crews'],
            ['48', 'Memories'],
          ].map(([n, l]) => (
            <View key={l} style={{ alignItems: 'center' }}>
              <Txt variant="section" color={palette.secondary}>{n}</Txt>
              <Txt variant="label" color={palette.muted}>{l}</Txt>
            </View>
          ))}
        </Card>

        <Card style={{ padding: 0 }}>
          {ROWS.map((r, i) => (
            <Pressable
              key={r.label}
              onPress={() => r.route && router.push(r.route as never)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 16,
                paddingVertical: 16,
                borderTopWidth: i === 0 ? 0 : 0.5,
                borderTopColor: palette.divider,
              }}>
              <Feather name={r.icon} size={18} color={palette.secondary} style={{ marginRight: 14 }} />
              <Txt variant="body" style={{ flex: 1, fontSize: 15 }}>{r.label}</Txt>
              <Feather name="chevron-right" size={18} color={palette.muted} />
            </Pressable>
          ))}
        </Card>
      </Screen>
    </Screen>
  );
}
