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
  TextInput,
  TextInputProps,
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
      <StatusBar style="dark" />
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
              <Feather name="chevron-left" size={26} color={palette.ink} />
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
            <Feather name="bell" size={22} color={palette.ink} />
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
  const fg = isPrimary ? palette.onPrimary : isSecondary ? palette.white : palette.ink;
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

/* ------------------------------------------------------- haptic helper */
// Lazy-required so the app runs even before expo-haptics is installed.
let _h: typeof import('expo-haptics') | undefined;
export function hapticTap() {
  try {
    const h = (_h ??= require('expo-haptics'));
    h.impactAsync(h.ImpactFeedbackStyle.Light);
  } catch {}
}

/* ------------------------------------------------------ PrimaryButton */
// Brief spec: full-width, 56px, 14px radius, brand-accent fill, press scale 0.97,
// haptic tap. Text is onPrimary (near-black) — white fails AA on terracotta.
export function PrimaryButton({
  label,
  onPress,
  icon,
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  icon?: keyof typeof Feather.glyphMap;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      onPressIn={hapticTap}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        styles.btnLg,
        {
          backgroundColor: palette.primary,
          opacity: disabled ? 0.4 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}>
      {icon && <Feather name={icon} size={18} color={palette.onPrimary} style={{ marginRight: 8 }} />}
      <Text style={[type.button, { color: palette.onPrimary }]}>{label}</Text>
    </Pressable>
  );
}

/* -------------------------------------------------------- GhostButton */
// Transparent fill, white text, 1px white border (brief). 56px / 14px radius.
export function GhostButton({
  label,
  onPress,
  icon,
  style,
}: {
  label: string;
  onPress?: () => void;
  icon?: keyof typeof Feather.glyphMap;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      onPressIn={hapticTap}
      style={({ pressed }) => [
        styles.btn,
        styles.btnLg,
        {
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: 'rgba(245,242,236,0.55)',
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}>
      {icon && <Feather name={icon} size={18} color={palette.ink} style={{ marginRight: 8 }} />}
      <Text style={[type.button, { color: palette.ink }]}>{label}</Text>
    </Pressable>
  );
}

/* --------------------------------------------------------- InputField */
// 56px, dark fill (#1A1A1A), 1px border (#333), 14px radius, white text,
// placeholder #666. Forwards all TextInput props.
export function InputField({ style, ...props }: TextInputProps & { style?: TextStyle }) {
  return (
    <TextInput
      placeholderTextColor={palette.placeholder}
      style={[
        {
          height: 56,
          backgroundColor: palette.card,
          borderWidth: 1,
          borderColor: palette.divider,
          borderRadius: 14,
          paddingHorizontal: 16,
          color: palette.ink,
          fontFamily: Fonts.body,
          fontSize: 16,
        },
        style,
      ]}
      {...props}
    />
  );
}

/* ------------------------------------------------------------------ FAB */
// 56px terracotta circle, ink icon (never white on terracotta — fails AA).
// The "Start a quest" control on the dashboard hub (Crew Hub option B).
export function Fab({
  icon = 'star',
  onPress,
  style,
}: {
  icon?: keyof typeof Feather.glyphMap;
  onPress?: () => void;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.fab, { opacity: pressed ? 0.9 : 1 }, style]}>
      <Feather name={icon} size={24} color={palette.onPrimary} />
    </Pressable>
  );
}

/* ----------------------------------------------------------------- Card */
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/* ----------------------------------------------------------------- Pill */
// StatusPill: active = success bg + white · waiting = primary bg + ink · none = divider bg + muted.
export function Pill({ kind, label }: { kind: 'active' | 'waiting' | 'none'; label: string }) {
  const map = {
    active: { bg: palette.success, fg: palette.white },
    waiting: { bg: palette.primary, fg: palette.onPrimary },
    none: { bg: palette.divider, fg: palette.muted },
  }[kind];
  return (
    <View style={[styles.pill, { backgroundColor: map.bg }]}>
      <View style={[styles.led, { backgroundColor: map.fg }]} />
      <Text style={[type.caption, { color: map.fg, fontFamily: Fonts.bodyMedium }]}>{label}</Text>
    </View>
  );
}
// Spec name. Screens may import either; both are the same component.
export const StatusPill = Pill;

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
          {ring === 'paid' ? (
            // Paid members read as a success-green disc with a white check.
            <Feather name="check" size={size * 0.5} color={palette.white} />
          ) : (
            <Text style={{ color: palette.white, fontFamily: Fonts.bodyBold, fontSize: size * 0.36 }}>
              {initials}
            </Text>
          )}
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

/* -------------------------------------------------------- AvatarCluster */
// Overlapping circles with paid/unpaid states + "+N" overflow (brief).
// paid → colored disc + white ring. unpaid → grey disc + ghost ring, dimmed.
export function AvatarCluster({
  members,
  size = 44,
  max = 5,
}: {
  members: { initials?: string; color?: string; paid?: boolean }[];
  size?: number;
  max?: number;
}) {
  const shown = members.slice(0, max);
  const overflow = members.length - shown.length;
  const ring = 3;
  const overlap = -size * 0.32;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((m, i) => {
        const paid = !!m.paid;
        return (
          <View
            key={i}
            style={{
              backgroundColor: paid ? palette.white : palette.divider,
              borderRadius: (size + ring * 2) / 2,
              padding: ring,
              marginLeft: i === 0 ? 0 : overlap,
              opacity: paid ? 1 : 0.65,
            }}>
            <View
              style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: paid ? m.color ?? palette.primary : palette.avGrey,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text
                style={{
                  color: paid ? palette.white : palette.muted,
                  fontFamily: Fonts.bodyBold,
                  fontSize: size * 0.34,
                }}>
                {m.initials ?? ''}
              </Text>
            </View>
          </View>
        );
      })}
      {overflow > 0 && (
        <View
          style={{
            backgroundColor: palette.divider,
            borderRadius: (size + ring * 2) / 2,
            padding: ring,
            marginLeft: overlap,
          }}>
          <View
            style={{
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: palette.card,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ color: palette.muted, fontFamily: Fonts.bodyBold, fontSize: size * 0.3 }}>
              +{overflow}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: 'transparent', paddingBottom: 12, paddingHorizontal: 20 },
  btnLg: { height: 56, borderRadius: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  wordmark: { fontFamily: Fonts.display, fontSize: 23, color: palette.secondary },
  headerTitle: { fontFamily: Fonts.display, fontSize: 20, color: palette.ink },
  bellDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.primary,
    borderWidth: 1.5,
    borderColor: palette.bg,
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
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: palette.primary,
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});

export { palette, type } from '@/constants/theme';
