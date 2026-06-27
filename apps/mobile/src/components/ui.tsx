/**
 * Aventure UI kit — Golden Hour design system primitives.
 * Import these in every screen instead of raw RN views for consistency.
 */
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fonts, palette, radius, type } from '@/constants/theme';

/* ----------------------------------------------------------------- Text */
type TxtVariant = keyof typeof type;
export function Txt({
  variant = 'body',
  color = palette.ink,
  style,
  children,
}: {
  variant?: TxtVariant;
  color?: string;
  style?: TextStyle | TextStyle[];
  children: React.ReactNode;
}) {
  return <Text style={[type[variant], { color }, style as TextStyle]}>{children}</Text>;
}

/* --------------------------------------------------------------- Screen */
export function Screen({
  children,
  scroll = false,
  bg = palette.bg,
  contentStyle,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  bg?: string;
  contentStyle?: ViewStyle;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar style="light" />
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[{ flexGrow: 1 }, contentStyle]}>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
      )}
    </View>
  );
}

/* --------------------------------------------------------------- Header */
export function AppHeader({
  wordmark = true,
  title,
  bell = false,
  back = false,
}: {
  wordmark?: boolean;
  title?: string;
  bell?: boolean;
  back?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          {back && (
            <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginRight: 10 }}>
              <Feather name="chevron-left" size={26} color={palette.white} />
            </Pressable>
          )}
          {wordmark ? (
            <Text style={styles.wordmark}>aventure</Text>
          ) : (
            <Text style={styles.headerTitle}>{title}</Text>
          )}
        </View>
        {bell && (
          <View>
            <Feather name="bell" size={22} color={palette.white} />
            <View style={styles.bellDot} />
          </View>
        )}
      </View>
    </View>
  );
}

/* --------------------------------------------------------------- Button */
type BtnVariant = 'primary' | 'secondary' | 'ghost';
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  style,
  height = 52,
}: {
  label: string;
  onPress?: () => void;
  variant?: BtnVariant;
  icon?: keyof typeof Feather.glyphMap;
  style?: ViewStyle;
  height?: number;
}) {
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';
  const bg = isPrimary ? palette.primary : isSecondary ? palette.secondary : 'transparent';
  const fg = isPrimary ? palette.ink : isSecondary ? palette.white : palette.ink;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        {
          height,
          backgroundColor: bg,
          borderWidth: variant === 'ghost' ? 1 : 0,
          borderColor: palette.divider,
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}>
      {icon && <Feather name={icon} size={17} color={fg} style={{ marginRight: 8 }} />}
      <Text style={[type.button, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/* ----------------------------------------------------------------- Card */
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/* ----------------------------------------------------------------- Pill */
export function Pill({ kind, label }: { kind: 'active' | 'waiting' | 'none'; label: string }) {
  const map = {
    active: { bg: palette.success, fg: palette.white },
    waiting: { bg: palette.primary, fg: palette.ink },
    none: { bg: palette.divider, fg: palette.muted },
  }[kind];
  return (
    <View style={[styles.pill, { backgroundColor: map.bg }]}>
      <View style={[styles.led, { backgroundColor: map.fg }]} />
      <Text style={[type.caption, { color: map.fg, fontFamily: Fonts.bodyMedium }]}>{label}</Text>
    </View>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <Text style={[type.label, { color: palette.muted, marginBottom: 12 }]}>{children}</Text>;
}

/* --------------------------------------------------------------- Avatars */
type Member = { initials: string; color: string; ring: 'active' | 'idle' | 'paid' };

// One avatar = colored status ring (outer) + white gap + filled disc with initials.
function Avatar({ initials, color, ring, size, first }: Member & { size: number; first: boolean }) {
  const ringColor = ring === 'active' ? palette.primary : ring === 'paid' ? palette.success : palette.divider;
  const fill = ring === 'paid' ? palette.success : color;
  return (
    <View
      style={{
        backgroundColor: ringColor, // outer ring
        borderRadius: (size + 8) / 2,
        padding: 2,
        marginLeft: first ? 0 : -10,
      }}>
      <View style={{ backgroundColor: palette.card, borderRadius: (size + 4) / 2, padding: 2 }}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: fill,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{ color: palette.white, fontFamily: Fonts.bodyBold, fontSize: size * 0.36 }}>
            {initials}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function AvatarRow({ members, size = 34, more }: { members: Member[]; size?: number; more?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {members.map((m, i) => (
        <Avatar key={i} {...m} size={size} first={i === 0} />
      ))}
      {more && (
        <View
          style={{
            backgroundColor: palette.divider,
            borderRadius: (size + 8) / 2,
            padding: 2,
            marginLeft: -10,
          }}>
          <View style={{ backgroundColor: palette.card, borderRadius: (size + 4) / 2, padding: 2 }}>
            <View
              style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: palette.bg,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text style={{ color: palette.muted, fontFamily: Fonts.bodyBold, fontSize: size * 0.32 }}>
                {more}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: palette.secondary, paddingBottom: 12, paddingHorizontal: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  wordmark: { fontFamily: Fonts.display, fontSize: 23, color: palette.white },
  headerTitle: { fontFamily: Fonts.display, fontSize: 20, color: palette.white },
  bellDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.primary,
    borderWidth: 1.5,
    borderColor: palette.secondary,
  },
  btn: {
    borderRadius: radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: palette.card,
    borderWidth: 0.5,
    borderColor: palette.divider,
    borderRadius: radius.card,
    padding: 18,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  led: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
});

export { palette, type } from '@/constants/theme';
