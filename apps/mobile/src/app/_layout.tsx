import {
  Fraunces_500Medium,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} from '@expo-google-fonts/fraunces';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppErrorBoundary } from '@/components/AppErrorBoundary';
import { lightPalette } from '@/constants/theme';
import { ChatProvider } from '@/data/chatStore';
import { JoinRequestsProvider } from '@/data/joinRequests';
import { SettingsProvider } from '@/data/settings';
import { AuthProvider } from '@/lib/auth/AuthProvider';

SplashScreen.preventAutoHideAsync();

// expo-router picks up this named export and wraps every route below the root
// layout with it, so a render throw shows a recovery screen, not a blank one.
export { AppErrorBoundary as ErrorBoundary };

export default function RootLayout() {
  const [loaded] = useFonts({
    Fraunces_500Medium,
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    // Satoshi (Fontshare): all upright weights registered. Body face per the
    // design system; SATOSHI_AVAILABLE is true in constants/theme.ts.
    'Satoshi-Light': require('@/assets/fonts/Satoshi-Light.ttf'),
    'Satoshi-Regular': require('@/assets/fonts/Satoshi-Regular.ttf'),
    'Satoshi-Medium': require('@/assets/fonts/Satoshi-Medium.ttf'),
    'Satoshi-Bold': require('@/assets/fonts/Satoshi-Bold.ttf'),
    'Satoshi-Black': require('@/assets/fonts/Satoshi-Black.ttf'),
  });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      {/* AuthProvider owns session state and the signed-out / onboarding
          route guard, so it sits outermost: the stores below it (and every
          screen) can assume an auth state has resolved. */}
      <AuthProvider>
        {/* App-wide stores (join requests, shared crew chat, settings) sit above the
            navigator so their state survives navigating between screens. */}
        <SettingsProvider>
          <JoinRequestsProvider>
            <ChatProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: lightPalette.background },
                  animation: 'slide_from_right',
                }}>
                {/* Hub: the 4-tab group. Tab bar lives in (tabs)/_layout.tsx. */}
                <Stack.Screen name="(tabs)" />
                {/* Quest detail: a primary destination, so a full-screen horizontal
                    push (300ms slide), not a dimmed sheet. Back returns to origin. */}
                <Stack.Screen name="quest-command" options={{ animation: 'slide_from_right' }} />
                {/* Crew members: read-only list, presented as a slide-up sheet. */}
                <Stack.Screen name="crew-members" options={{ presentation: 'modal' }} />
                {/* Live-quest flow: presented as a modal so the tab bar hides, with
                    swipe-to-dismiss/back disabled so a quest can't be accidentally exited. */}
                <Stack.Screen
                  name="(quest)"
                  options={{ presentation: 'modal', gestureEnabled: false }}
                />
              </Stack>
            </ChatProvider>
          </JoinRequestsProvider>
        </SettingsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
