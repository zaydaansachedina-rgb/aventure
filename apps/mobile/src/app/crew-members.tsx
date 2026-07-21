/**
 * Crew members — a dedicated, read-only list of everyone in a crew, opened by
 * tapping the avatar cluster (including the "+N" overflow) on the crew page. Shows
 * each member's avatar, name, and a Crew Leader badge. Management lives in Crew
 * settings, not here. Presented as a slide-up sheet (see root _layout).
 */
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatars } from '@/components/home/parts';
import { crewById } from '@/data/crews';
import { nw } from '@/theme/natureWarm';

export default function CrewMembers() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { crew: crewId } = useLocalSearchParams<{ crew?: string }>();
  const crew = crewById(crewId);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Feather name="chevron-down" size={24} color={nw.color.cream} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>{crew.name}</Text>
          <Text style={styles.sub}>{crew.memberCount} of {crew.capacity} members</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          {crew.members.map((m, i) => (
            <View key={m.initials + m.name} style={[styles.row, i > 0 && styles.divider]}>
              <Avatars items={[m.initials]} size={38} ring={nw.color.surface} />
              <Text style={styles.name}>
                {m.name}
                {m.you ? ' (you)' : ''}
              </Text>
              {m.leader && (
                <View style={styles.leaderBadge}>
                  <Text style={styles.leaderTxt}>Crew Leader</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </ScrollView>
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
  title: { fontFamily: nw.font.serifMid, fontSize: 17, color: nw.color.cream },
  sub: { fontFamily: nw.font.body, fontSize: 12, color: nw.color.sage, marginTop: 1 },

  content: { padding: 20, paddingBottom: 40 },
  card: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    paddingHorizontal: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: nw.color.line },
  name: { flex: 1, marginLeft: 12, fontFamily: nw.font.bodyMed, fontSize: 15, color: nw.color.cream },
  leaderBadge: {
    backgroundColor: 'rgba(226,105,62,0.14)',
    borderRadius: nw.radius.pill,
    paddingHorizontal: 10,
    height: 24,
    justifyContent: 'center',
  },
  leaderTxt: { fontFamily: nw.font.bodyMed, fontSize: 11, color: nw.color.ember },
});
