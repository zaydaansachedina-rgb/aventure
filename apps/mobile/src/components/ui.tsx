/**
 * Aventure UI kit — design system primitives, mode-aware (light default, dusk
 * for the 4 high-emotion quest screens). Import these in every screen instead
 * of raw RN views for consistency. Colors come from lightPalette/duskPalette
 * in constants/theme; every primitive takes a `mode` prop (default 'light').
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
import { Fonts, lightPalette, duskPalette, radius, type } from '@/constants/theme';

export type UIMode = 'light' | 'dusk';

/**
 * Resolves the semantic colors every primitive reads, per mode. The dusk
 * palette has no `border` token by design (depth comes from the background →
 * surfaceRaised tonal step instead), so the roles below map as follows:
 *   - surface:     light `surface`        → dusk `surfaceRaised`
 *   - hairline:    light `border`         → dusk `textMuted` (only place a
 *                  hairline/neutral stroke is needed in dusk; no token exists)
 *   - neutralFill: light `border`         → dusk `surfaceRaised` (idle fills)
 *   - onSuccess:   light white (7.47:1 on success fill) → dusk `onAccent`
 *                  dark ink (8.28:1 on success fill, per the token table)
 */
function modeColors(mode: UIMode) {
  const dusk = mode === 'dusk';
  const p = dusk ? duskPalette : lightPalette;
  return {
    bg: p.background,
    surface: dusk ? duskPalette.surfaceRaised : lightPalette.surface,
    text: p.textPrimary,
    muted: p.textMuted,
    accent: p.accent,
    onAccent: p.onAccent,
    success: p.success,
    danger: p.danger,
    hairline: dusk ? duskPalette.textMuted : lightPalette.border,
    neutralFill: dusk ? duskPalette.surfaceRaised : lightPalette.border,
    onSuccess: dusk ? duskPalette.onAccent : '#FFFFFF',
    white: '#FFFFFF', // initials on arbitrary member-supplied avatar colors
  };
}

/* ----------------------------------------------------------------- Text */
type TxtVariant = keyof typeof type;
export function Txt({
  variant = 'body',
  color,
  style,
  children,
  mode = 'light',
}: {
  variant?: TxtVariant;
  color?: string;
  style?: TextStyle | TextStyle[];
  children: React.ReactNode;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
  return <Text style={[type[variant], { color: color ?? c.text }, style as TextStyle]}>{children}</Text>;
}

/* --------------------------------------------------------------- Screen */
export function Screen({
  children,
  scroll = false,
  bg,
  contentStyle,
  mode = 'light',
}: {
  children: React.ReactNode;
  scroll?: boolean;
  bg?: string;
  contentStyle?: ViewStyle;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
  return (
    <View style={{ flex: 1, backgroundColor: bg ?? c.bg }}>
      {/* Status bar follows the screen's mode: dark icons on light canvas,
          light icons on dusk canvas. */}
      <StatusBar style={mode === 'dusk' ? 'light' : 'dark'} />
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
  mode = 'light',
}: {
  wordmark?: boolean;
  title?: string;
  bell?: boolean;
  back?: boolean;
  mode?: UIMode;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const c = modeColors(mode);
  return (
    <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          {back && (
            <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginRight: 10 }}>
              <Feather name="chevron-left" size={26} color={c.text} />
            </Pressable>
          )}
          {wordmark ? (
            <Text style={[styles.wordmark, { color: c.text }]}>aventure</Text>
          ) : (
            <Text style={[styles.headerTitle, { color: c.text }]}>{title}</Text>
          )}
        </View>
        {bell && (
          <View>
            <Feather name="bell" size={22} color={c.text} />
            <View style={[styles.bellDot, { backgroundColor: c.accent, borderColor: c.bg }]} />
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
  mode = 'light',
}: {
  label: string;
  onPress?: () => void;
  variant?: BtnVariant;
  icon?: keyof typeof Feather.glyphMap;
  style?: ViewStyle;
  height?: number;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';
  // primary = the one accent fill. secondary = neutral surface + hairline
  // (the retired jade second-accent style is not carried over: one accent only).
  const bg = isPrimary ? c.accent : isSecondary ? c.surface : 'transparent';
  const fg = isPrimary ? c.onAccent : c.text;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        {
          height,
          backgroundColor: bg,
          borderWidth: variant === 'ghost' || isSecondary ? 1 : 0,
          borderColor: c.hairline,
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
// Brief spec: full-width, 56px, 8px radius, accent fill, press scale 0.97,
// haptic tap. Text is onAccent (near-black) — white fails AA on the accent.
export function PrimaryButton({
  label,
  onPress,
  icon,
  disabled,
  style,
  mode = 'light',
}: {
  label: string;
  onPress?: () => void;
  icon?: keyof typeof Feather.glyphMap;
  disabled?: boolean;
  style?: ViewStyle;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
  return (
    <Pressable
      onPress={onPress}
      onPressIn={hapticTap}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        styles.btnLg,
        {
          backgroundColor: c.accent,
          opacity: disabled ? 0.4 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}>
      {icon && <Feather name={icon} size={18} color={c.onAccent} style={{ marginRight: 8 }} />}
      <Text style={[type.button, { color: c.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

/* -------------------------------------------------------- GhostButton */
// Transparent fill, primary-text color, 1px hairline border. 56px / 8px radius.
export function GhostButton({
  label,
  onPress,
  icon,
  style,
  mode = 'light',
}: {
  label: string;
  onPress?: () => void;
  icon?: keyof typeof Feather.glyphMap;
  style?: ViewStyle;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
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
          borderColor: c.hairline,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}>
      {icon && <Feather name={icon} size={18} color={c.text} style={{ marginRight: 8 }} />}
      <Text style={[type.button, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
}

/* --------------------------------------------------------- InputField */
// 56px, surface fill, 1px hairline border, 8px radius, primary-text color,
// muted placeholder. Forwards all TextInput props.
export function InputField({
  style,
  mode = 'light',
  ...props
}: TextInputProps & { style?: TextStyle; mode?: UIMode }) {
  const c = modeColors(mode);
  return (
    <TextInput
      placeholderTextColor={c.muted}
      style={[
        {
          height: 56,
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.hairline,
          borderRadius: radius.input,
          paddingHorizontal: 16,
          color: c.text,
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
// 56px accent circle, onAccent icon. The "Start a quest" control on the
// dashboard hub (Crew Hub option B). No shadow — depth comes from tonal steps.
export function Fab({
  icon = 'star',
  onPress,
  style,
  mode = 'light',
}: {
  icon?: keyof typeof Feather.glyphMap;
  onPress?: () => void;
  style?: ViewStyle;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.fab, { backgroundColor: c.accent, opacity: pressed ? 0.9 : 1 }, style]}>
      <Feather name={icon} size={24} color={c.onAccent} />
    </Pressable>
  );
}

/* ----------------------------------------------------------------- Card */
export function Card({
  children,
  style,
  mode = 'light',
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.hairline }, style]}>
      {children}
    </View>
  );
}

/* ----------------------------------------------------------------- Pill */
// StatusPill: active = success fill + onSuccess · waiting = accent fill + onAccent · none = neutralFill + muted.
export function Pill({
  kind,
  label,
  mode = 'light',
}: {
  kind: 'active' | 'waiting' | 'none';
  label: string;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
  const map = {
    active: { bg: c.success, fg: c.onSuccess },
    waiting: { bg: c.accent, fg: c.onAccent },
    none: { bg: c.neutralFill, fg: c.muted },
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

export function SectionLabel({
  children,
  mode = 'light',
}: {
  children: React.ReactNode;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
  return <Text style={[type.label, { color: c.muted, marginBottom: 12 }]}>{children}</Text>;
}

/* --------------------------------------------------------------- Avatars */
type Member = { initials: string; color: string; ring: 'active' | 'idle' | 'paid' };

// One avatar = colored status ring (outer) + surface gap + filled disc with initials.
function Avatar({
  initials,
  color,
  ring,
  size,
  first,
  mode,
}: Member & { size: number; first: boolean; mode: UIMode }) {
  const c = modeColors(mode);
  // active ring = the one accent (sanctioned live-status use); paid = success;
  // idle = muted/neutral hairline tone, never accent.
  const ringColor = ring === 'active' ? c.accent : ring === 'paid' ? c.success : c.hairline;
  const fill = ring === 'paid' ? c.success : color;
  return (
    <View
      style={{
        backgroundColor: ringColor, // outer ring
        borderRadius: (size + 8) / 2,
        padding: 2,
        marginLeft: first ? 0 : -10,
      }}>
      <View style={{ backgroundColor: c.surface, borderRadius: (size + 4) / 2, padding: 2 }}>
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
            // Paid members read as a success disc with a check (onSuccess ink).
            <Feather name="check" size={size * 0.5} color={c.onSuccess} />
          ) : (
            <Text style={{ color: c.white, fontFamily: Fonts.bodyBold, fontSize: size * 0.36 }}>
              {initials}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

export function AvatarRow({
  members,
  size = 34,
  more,
  mode = 'light',
}: {
  members: Member[];
  size?: number;
  more?: string;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {members.map((m, i) => (
        <Avatar key={i} {...m} size={size} first={i === 0} mode={mode} />
      ))}
      {more && (
        <View
          style={{
            backgroundColor: c.hairline,
            borderRadius: (size + 8) / 2,
            padding: 2,
            marginLeft: -10,
          }}>
          <View style={{ backgroundColor: c.surface, borderRadius: (size + 4) / 2, padding: 2 }}>
            <View
              style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: c.bg,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text style={{ color: c.muted, fontFamily: Fonts.bodyBold, fontSize: size * 0.32 }}>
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
// paid → member-colored (or accent) disc + surface ring. unpaid → neutral
// disc + hairline ring, dimmed.
export function AvatarCluster({
  members,
  size = 44,
  max = 5,
  mode = 'light',
}: {
  members: { initials?: string; color?: string; paid?: boolean }[];
  size?: number;
  max?: number;
  mode?: UIMode;
}) {
  const c = modeColors(mode);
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
              backgroundColor: paid ? c.surface : c.hairline,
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
                backgroundColor: paid ? m.color ?? c.accent : c.neutralFill,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text
                style={{
                  color: paid ? (m.color ? c.white : c.onAccent) : c.muted,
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
            backgroundColor: c.hairline,
            borderRadius: (size + ring * 2) / 2,
            padding: ring,
            marginLeft: overlap,
          }}>
          <View
            style={{
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: c.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ color: c.muted, fontFamily: Fonts.bodyBold, fontSize: size * 0.3 }}>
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
  btnLg: { height: 56, borderRadius: radius.button },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  wordmark: { fontFamily: Fonts.display, fontSize: 23 },
  headerTitle: { fontFamily: Fonts.display, fontSize: 20 },
  bellDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  btn: {
    borderRadius: radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderWidth: 0.5,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export { type } from '@/constants/theme';
