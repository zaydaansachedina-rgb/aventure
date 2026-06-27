import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { AppHeader, AvatarRow, Screen, Txt } from '@/components/ui';
import { palette } from '@/constants/theme';

const LINES = [
  'Reading the crew…',
  'Matching tonight’s mood…',
  'Finding the right room…',
  'Booking your table…',
  'Locking in confirmations…',
];

export default function AiBooking() {
  const router = useRouter();
  const [line, setLine] = useState(0);
  const pulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: 900, useNativeDriver: true }),
      ]),
    ).start();
    const t = setInterval(() => setLine((l) => (l + 1) % LINES.length), 1600);
    const go = setTimeout(() => router.replace('/quest-reveal'), 8500);
    return () => {
      clearInterval(t);
      clearTimeout(go);
    };
  }, [pulse, router]);

  return (
    <Screen bg={palette.secondary}>
      <AppHeader wordmark={false} title="" />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Animated.View style={{ opacity: pulse }}>
          <AvatarRow
            size={44}
            more="+2"
            members={[
              { initials: 'ZM', color: palette.avA, ring: 'active' },
              { initials: 'KA', color: palette.avB, ring: 'active' },
              { initials: 'JP', color: palette.avC, ring: 'active' },
            ]}
          />
        </Animated.View>
        <Txt variant="section" color={palette.white} style={{ textAlign: 'center', marginTop: 40 }}>
          Building your night…
        </Txt>
        <Txt variant="secondary" color="#CDE7DC" style={{ textAlign: 'center', marginTop: 10 }}>
          {LINES[line]}
        </Txt>
      </View>
    </Screen>
  );
}
