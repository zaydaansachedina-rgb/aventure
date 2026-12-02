/**
 * Root error fallback (M7). expo-router renders this in place of any route
 * subtree that throws during render, instead of a white screen.
 *
 * Deliberately uses system fonts and plain RN primitives: it can render before
 * custom fonts load, and it must not depend on anything that might itself be
 * the thing that threw.
 */
import type { ErrorBoundaryProps } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { lightPalette } from '@/constants/theme';

export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.root} accessibilityRole="alert">
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.body}>
        This screen hit a problem it could not recover from. Try again, and if it keeps
        happening, close and reopen the app.
      </Text>
      {__DEV__ ? <Text style={styles.detail}>{error.message}</Text> : null}
      <Pressable
        onPress={retry}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Try again">
        <Text style={styles.buttonTxt}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    padding: 32,
    backgroundColor: lightPalette.background,
  },
  title: { fontSize: 24, fontWeight: '700', color: lightPalette.textPrimary },
  body: { marginTop: 10, fontSize: 16, lineHeight: 22, color: lightPalette.textMuted },
  detail: { marginTop: 16, fontSize: 13, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), color: lightPalette.textMuted },
  button: {
    marginTop: 28,
    alignSelf: 'flex-start',
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 999,
    backgroundColor: lightPalette.textPrimary,
  },
  buttonTxt: { fontSize: 16, fontWeight: '600', color: lightPalette.background },
});
