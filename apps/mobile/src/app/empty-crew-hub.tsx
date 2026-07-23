import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppHeader, Button, Screen, Txt } from '@/components/ui';
import { lightPalette } from '@/constants/theme';

export default function EmptyCrewHub() {
  const router = useRouter();
  return (
    <Screen>
      <AppHeader wordmark bell />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 36 }}>
        {/* abstract overlapping people illustration */}
        <View style={{ width: 200, height: 150, marginBottom: 30 }}>
          <View style={{ position: 'absolute', left: 6, top: 30, width: 96, height: 96, borderRadius: 48, backgroundColor: lightPalette.border }} />
          <View style={{ position: 'absolute', left: 74, top: 8, width: 78, height: 78, borderRadius: 39, backgroundColor: lightPalette.border }} />
          <View style={{ position: 'absolute', left: 120, top: 60, width: 64, height: 64, borderRadius: 32, backgroundColor: lightPalette.border }} />
          <View
            style={{
              position: 'absolute', left: 70, top: 58, width: 56, height: 56, borderRadius: 28,
              backgroundColor: lightPalette.primary, alignItems: 'center', justifyContent: 'center',
            }}>
            <Feather name="users" size={26} color={lightPalette.onAccent} />
          </View>
        </View>

        <Txt variant="section" style={{ textAlign: 'center' }}>You&apos;re not in a crew yet.</Txt>
        <Txt variant="secondary" color={lightPalette.textMuted} style={{ textAlign: 'center', marginTop: 10, maxWidth: 280 }}>
          Create one or join your friends to start your first quest.
        </Txt>

        <View style={{ width: '100%', maxWidth: 300, marginTop: 30, gap: 12 }}>
          <Button label="Create a crew" icon="plus" onPress={() => router.push('/create-crew')} />
          <Button label="Join a crew" variant="ghost" onPress={() => router.push('/join-crew')} />
        </View>
      </View>
    </Screen>
  );
}
