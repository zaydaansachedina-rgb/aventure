/**
 * Warm — shared shell primitives for the Nature × Warm tab screens (Explore,
 * Memories, Profile). Keeps the base canvas + header identical across tabs so the
 * theme reads as one system. Pairs with the parts in components/home/parts.tsx.
 */
import { Feather } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { nw } from '@/theme/natureWarm';

/** Full-screen warm canvas with a light status bar. */
export function WarmScreen({ children }: { children: ReactNode }) {
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {children}
    </View>
  );
}

/** Warm header — serif title, top safe-area aware, optional subtitle. */
export function WarmHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

/** Flow header — back chevron + centered title, top safe-area aware. For stacked
 *  screens (quest flow, crew pages) that need a back affordance. */
export function FlowHeader({ title, onBack }: { title: string; onBack: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.flowHeader, { paddingTop: insets.top + 6 }]}>
      <Pressable onPress={onBack} hitSlop={10} style={styles.flowBack}>
        <Feather name="chevron-left" size={24} color={nw.color.cream} />
      </Pressable>
      <Text style={styles.flowTitle}>{title}</Text>
      <View style={{ width: 24 }} />
    </View>
  );
}

/** Shared warm button. primary = ember; secondary = lifted surface; ghost = outline. */
export function WarmButton({
  label,
  icon,
  variant = 'primary',
  onPress,
  disabled,
  style,
}: {
  label: string;
  icon?: keyof typeof Feather.glyphMap;
  variant?: 'primary' | 'secondary' | 'ghost';
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const primary = variant === 'primary';
  const fg = primary ? nw.color.emberInk : variant === 'secondary' ? '#FFFFFF' : nw.color.cream;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.btn,
        primary && styles.btnPrimary,
        variant === 'secondary' && styles.btnSecondary,
        variant === 'ghost' && styles.btnGhost,
        disabled && { opacity: 0.5 },
        style,
      ]}>
      {icon ? <Feather name={icon} size={17} color={fg} /> : null}
      <Text style={[styles.btnTxt, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  title: { fontFamily: nw.font.serif, fontSize: 26, lineHeight: 31, color: nw.color.cream },
  subtitle: { fontFamily: nw.font.body, fontSize: 13.5, color: nw.color.sage, marginTop: 4 },

  flowHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  flowBack: { width: 24, alignItems: 'flex-start' },
  flowTitle: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.cream },

  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, height: 54, borderRadius: 15 },
  btnPrimary: { backgroundColor: nw.color.ember },
  btnSecondary: { backgroundColor: nw.color.secondary },
  btnGhost: { backgroundColor: 'transparent', borderWidth: StyleSheet.hairlineWidth, borderColor: nw.color.line },
  btnTxt: { fontFamily: nw.font.bodyBold, fontSize: 16 },
});
