import { Stack } from 'expo-router';
import { lightPalette } from '@/constants/theme';

/**
 * Live-quest flow group. This group is presented as a modal by the root stack
 * (see src/app/_layout.tsx), so the bottom tab bar is hidden for the whole
 * quest. Swipe-back / swipe-to-dismiss is disabled here: once a quest is live,
 * a stray gesture shouldn't drop the crew out of it. Steps advance forward via
 * router.push and are unwound explicitly (e.g. a close button), not by gesture.
 */
export default function QuestLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: false,
        contentStyle: { backgroundColor: lightPalette.background },
        animation: 'slide_from_right',
      }}
    />
  );
}
