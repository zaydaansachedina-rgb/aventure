/**
 * Crew chat — a real, always-accessible chat for a crew (not buried in a quest).
 * Reached from the crew page. The message list + composer come from the shared
 * CrewChatPanel (also used inside the live quest), so the two behave identically.
 */
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { CrewChatPanel } from '@/components/CrewChatPanel';
import { crewById } from '@/data/crews';
import { nw } from '@/theme/natureWarm';

export default function CrewChat() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { crew: crewId } = useLocalSearchParams<{ crew?: string }>();
  const crew = crewById(crewId);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {/* header */}
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.back}>
          <Feather name="chevron-left" size={24} color={nw.color.cream} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{crew.name}</Text>
          <Text style={styles.headerSub}>{crew.memberCount} members</Text>
        </View>
        <Feather name="users" size={20} color={nw.color.sage} />
      </View>

      <CrewChatPanel crewId={crew.id} placeholder={`Message ${crew.name}…`} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: nw.color.line,
  },
  back: { width: 24, alignItems: 'flex-start' },
  headerTitle: { fontFamily: nw.font.serifMid, fontSize: 17, color: nw.color.cream },
  headerSub: { fontFamily: nw.font.body, fontSize: 12, color: nw.color.sage, marginTop: 1 },
});
