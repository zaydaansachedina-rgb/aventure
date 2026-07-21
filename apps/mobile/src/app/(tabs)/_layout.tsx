import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { nw } from '@/theme/natureWarm';

// Tabs: Home / Quests / Crews / Explore / Profile. (Memories folded into Crews +
// Profile.) Tab bar is Nature × Warm — ember active, sage inactive.
const ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  index: 'home',
  quests: 'zap',
  crews: 'users',
  explore: 'compass',
  profile: 'user',
};
const LABELS: Record<string, string> = {
  index: 'Home',
  quests: 'Quests',
  crews: 'Crews',
  explore: 'Explore',
  profile: 'Profile',
};

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const color = focused ? nw.color.secondary : nw.color.sage;
        return (
          <Pressable
            key={route.key}
            style={styles.tab}
            onPress={() => {
              const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
            }}>
            <Feather name={ICONS[route.name] ?? 'circle'} size={22} color={color} />
            <Text style={[styles.label, { color, fontFamily: focused ? nw.font.bodyBold : nw.font.bodyMed }]}>
              {LABELS[route.name] ?? route.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <CustomTabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="quests" />
      <Tabs.Screen name="crews" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: nw.color.baseDeep,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: nw.color.line,
    paddingTop: 9,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  label: { fontSize: 10 },
});
