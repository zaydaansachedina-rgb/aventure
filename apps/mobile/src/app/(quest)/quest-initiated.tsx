import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { AppHeader, AvatarRow, Button, Screen, Txt } from '@/components/ui';
import { lightPalette } from '@/constants/theme';

export default function QuestInitiated() {
  const router = useRouter();

  // Energetic entrance: the badge springs in, the copy lifts up after it.
  const pop = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 1, duration: 360, useNativeDriver: true }),
    ]).start();
  }, [pop, rise]);

  const badgeScale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  const riseY = rise.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });

  return (
    <Screen>
      <AppHeader wordmark={false} title="New quest" back />
      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View
            style={{
              width: 96, height: 96, borderRadius: 48, backgroundColor: lightPalette.primary,
              alignItems: 'center', justifyContent: 'center', marginBottom: 24,
              transform: [{ scale: badgeScale }],
            }}>
            <Txt variant="display" color={lightPalette.onAccent}>★</Txt>
          </Animated.View>
          <Animated.View style={{ alignItems: 'center', opacity: rise, transform: [{ translateY: riseY }] }}>
            <Txt variant="display" style={{ textAlign: 'center' }}>A quest is brewing.</Txt>
            <Txt variant="body" color={lightPalette.textMuted} style={{ textAlign: 'center', marginTop: 12, maxWidth: 300 }}>
              Everyone in The Usual Suspects just got a notification. Pick your budget and the crew
              votes. No group-chat chaos.
            </Txt>
            <View style={{ marginTop: 28 }}>
              <AvatarRow
                size={38}
                more="+2"
                members={[
                  { initials: 'ZM', color: lightPalette.accent, ring: 'active' },
                  { initials: 'KA', color: lightPalette.success, ring: 'active' },
                  { initials: 'JP', color: lightPalette.textMuted, ring: 'active' },
                  { initials: 'RS', color: lightPalette.accent, ring: 'active' },
                ]}
              />
            </View>
          </Animated.View>
        </View>
        <Button label="Choose your budget" icon="arrow-right" onPress={() => router.push('/budget')} />
      </View>
    </Screen>
  );
}
