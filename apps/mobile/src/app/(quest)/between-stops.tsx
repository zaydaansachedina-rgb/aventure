import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppHeader, Button, Txt } from '@/components/ui';
import { Fonts, lightPalette, radius, Spacing } from '@/constants/theme';

/**
 * Between stops — the only screen used *outdoors*, on someone's shared phone,
 * while walking. So it's deliberately the simplest, highest-contrast screen in
 * the quest: one big countdown, one destination, one big "open Maps" button.
 * No cards, no chrome competing for attention.
 */

const DEST = {
  name: 'Gusto 101',
  address: '101 Portland St',
  distance: '0.4 km · 5 min walk',
};
// Deep link target for the Maps handoff.
const DEST_QUERY = encodeURIComponent(`${DEST.name} ${DEST.address} Toronto`);

const START_SECONDS = 12 * 60; // travel-time countdown to the next stop

function fmt(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function BetweenStops() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [remaining, setRemaining] = useState(START_SECONDS);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timer.current = setInterval(() => {
      setRemaining((r) => (r <= 0 ? 0 : r - 1));
    }, 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const openMaps = (provider: 'google' | 'apple') => {
    const url =
      provider === 'google'
        ? `https://www.google.com/maps/dir/?api=1&destination=${DEST_QUERY}&travelmode=walking`
        : `http://maps.apple.com/?daddr=${DEST_QUERY}&dirflg=w`;
    Linking.openURL(url).catch(() => {
      /* no maps handler available — no-op */
    });
  };

  const arrived = remaining <= 0;

  return (
    <View style={styles.root}>
      <AppHeader wordmark={false} title="On the move" back />

      <View style={styles.body}>
        <Txt variant="label" color={lightPalette.textMuted} style={{ textAlign: 'center' }}>
          Next stop
        </Txt>
        <Txt style={styles.dest}>{DEST.name}</Txt>
        <Txt variant="body" color={lightPalette.textMuted} style={{ textAlign: 'center', marginTop: 6 }}>
          {DEST.address}
        </Txt>

        {/* big, glanceable countdown */}
        <View style={styles.timerBlock}>
          <Txt variant="label" color={lightPalette.textMuted} style={{ textAlign: 'center' }}>
            {arrived ? 'You should be there' : 'Arrive in'}
          </Txt>
          <Txt style={styles.timer}>{arrived ? 'Arrived' : fmt(remaining)}</Txt>
          <View style={styles.distRow}>
            <Feather name="map-pin" size={16} color={lightPalette.textPrimary} style={{ marginRight: 6 }} />
            <Txt variant="body" color={lightPalette.textPrimary}>
              {DEST.distance}
            </Txt>
          </View>
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.section }]}>
        <Button
          label="Open in Google Maps"
          icon="navigation"
          height={60}
          onPress={() => openMaps('google')}
        />
        <Pressable onPress={() => openMaps('apple')} style={styles.appleLink}>
          <Feather name="map" size={16} color={lightPalette.textPrimary} style={{ marginRight: 8 }} />
          <Txt variant="button" color={lightPalette.textPrimary}>
            Open in Apple Maps
          </Txt>
        </Pressable>
        <Button
          label="We’re here"
          icon="check"
          variant="secondary"
          height={56}
          style={{ marginTop: 14 }}
          onPress={() => router.push('/step-by-step-instructions')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: lightPalette.background },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
  },
  dest: {
    fontFamily: Fonts.displayBold,
    fontSize: 40,
    lineHeight: 46,
    color: lightPalette.textPrimary,
    textAlign: 'center',
    marginTop: 14,
  },
  timerBlock: {
    marginTop: Spacing.six,
    alignItems: 'center',
  },
  timer: {
    fontFamily: Fonts.displayBold,
    fontSize: 76,
    lineHeight: 84,
    color: lightPalette.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  distRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    backgroundColor: lightPalette.surface,
    borderWidth: 0.5,
    borderColor: lightPalette.border,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  footer: { paddingHorizontal: Spacing.section },
  appleLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
});
