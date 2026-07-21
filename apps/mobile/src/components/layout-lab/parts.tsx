/**
 * LAYOUT LAB — shared presentational parts (lab-local, deletable with the folder).
 * Kept tiny and shared so the warm color/feel stays identical across all 10.
 */
import { Feather } from '@expo/vector-icons';
import { useMemo } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LAB } from './content';
import { nw } from './theme';

/**
 * LabNoise — tiled film-grain / noise overlay. RN has no noise shader and we
 * ship no image asset, so this is the native translation: a deterministic field
 * of tiny specks (seeded PRNG → memoized, so it never reshuffles on re-render).
 * Drop it in an `overflow:'hidden'` parent (absoluteFill) for the gritty,
 * lit-by-firelight texture the wild layouts want. Tune with density/opacity.
 */
export function LabNoise({
  density = 170,
  opacity = 0.5,
  tint = nw.color.cream,
  seed = 7,
  style,
}: {
  density?: number;
  opacity?: number;
  tint?: string;
  seed?: number;
  style?: ViewStyle;
}) {
  const specks = useMemo(() => {
    // mulberry32 — tiny deterministic PRNG so the grain is stable per seed.
    let s = seed >>> 0;
    const rand = () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return Array.from({ length: density }, () => ({
      left: `${rand() * 100}%`,
      top: `${rand() * 100}%`,
      size: rand() < 0.85 ? 1 : 2,
      o: 0.25 + rand() * 0.75,
    }));
  }, [density, seed]);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }, style]}>
      {specks.map((p, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: p.left as unknown as number,
            top: p.top as unknown as number,
            width: p.size,
            height: p.size,
            borderRadius: p.size,
            backgroundColor: tint,
            opacity: p.o,
          }}
        />
      ))}
    </View>
  );
}

/**
 * EmberGlow — soft warm radial halo. RN has no radial-gradient, so this is the
 * native translation: stacked translucent ember circles fading outward. Drop it
 * behind content for the "lit from within" feel.
 */
export function EmberGlow({
  size = 320,
  style,
  intensity = 1,
}: {
  size?: number;
  style?: ViewStyle;
  intensity?: number;
}) {
  const rings = [
    { s: size, o: 0.05 * intensity },
    { s: size * 0.7, o: 0.08 * intensity },
    { s: size * 0.45, o: 0.13 * intensity },
    { s: size * 0.24, o: 0.18 * intensity },
  ];
  return (
    <View pointerEvents="none" style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
      {rings.map((r, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            width: r.s,
            height: r.s,
            borderRadius: r.s / 2,
            backgroundColor: nw.color.ember,
            opacity: r.o,
          }}
        />
      ))}
    </View>
  );
}

/** Avatar cluster — initials discs, overlapping, with an optional "+N" chip. */
export function LabAvatars({
  items,
  more,
  size = 34,
  ring = nw.color.surface,
}: {
  items: string[];
  more?: string;
  size?: number;
  ring?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {items.map((a, i) => (
        <View
          key={i}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: nw.color.surfaceAlt,
            borderWidth: 2,
            borderColor: ring,
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: i === 0 ? 0 : -size * 0.34,
          }}>
          <Text style={{ color: nw.color.cream, fontFamily: nw.font.bodyBold, fontSize: size * 0.34 }}>
            {a}
          </Text>
        </View>
      ))}
      {more && (
        <View
          style={{
            height: size,
            paddingHorizontal: 10,
            borderRadius: size / 2,
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderColor: ring,
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: -size * 0.34,
          }}>
          <Text style={{ color: nw.color.creamDim, fontFamily: nw.font.bodyBold, fontSize: size * 0.32 }}>
            {more}
          </Text>
        </View>
      )}
    </View>
  );
}

const TAB_ICON: Record<string, keyof typeof Feather.glyphMap> = {
  Home: 'home',
  Memories: 'heart',
  Explore: 'compass',
  Profile: 'user',
};

/** Bottom tab bar mock — Home active in ember. */
export function LabTabBar({ floating = false }: { floating?: boolean }) {
  return (
    <View style={[styles.tabBar, floating && styles.tabFloating]}>
      {LAB.tabs.map((t, i) => {
        const active = i === 0;
        return (
          <View key={t} style={styles.tab}>
            <Feather
              name={TAB_ICON[t]}
              size={22}
              color={active ? nw.color.ember : nw.color.sage}
            />
            <Text
              style={{
                marginTop: 4,
                fontFamily: active ? nw.font.bodyBold : nw.font.body,
                fontSize: 10.5,
                color: active ? nw.color.ember : nw.color.sage,
              }}>
              {t}
            </Text>
            {active && <View style={styles.activeUnderline} />}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    paddingTop: 10,
    paddingBottom: 22,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: nw.color.line,
    backgroundColor: nw.color.baseDeep,
  },
  tabFloating: {
    borderTopWidth: 0,
    backgroundColor: 'rgba(8,12,9,0.6)',
  },
  tab: { flex: 1, alignItems: 'center' },
  activeUnderline: {
    position: 'absolute',
    bottom: -6,
    width: 18,
    height: 2,
    borderRadius: 2,
    backgroundColor: nw.color.ember,
  },
});
