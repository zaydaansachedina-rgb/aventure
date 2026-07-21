/**
 * Crew page — Nature × Warm. One clear focus per block: crew identity (with a
 * TAPPABLE avatar cluster that opens the full member list), an always-accessible
 * CREW CHAT preview, that crew's quests, quest history, then the actions. The
 * standalone Members list was removed — members live behind the avatar cluster.
 * Param-driven by `crew` id (defaults to the first).
 */
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Avatars } from '@/components/home/parts';
import { QuestListCard } from '@/components/home/QuestBits';
import { crewById } from '@/data/crews';
import { byCrew } from '@/data/quests';
import { nw } from '@/theme/natureWarm';

function WarmButton({
  label,
  icon,
  variant = 'primary',
  onPress,
}: {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  variant?: 'primary' | 'ghost';
  onPress: () => void;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable style={[styles.btn, primary ? styles.btnPrimary : styles.btnGhost]} onPress={onPress}>
      <Feather name={icon} size={17} color={primary ? nw.color.emberInk : nw.color.cream} />
      <Text style={[styles.btnTxt, { color: primary ? nw.color.emberInk : nw.color.cream }]}>{label}</Text>
    </Pressable>
  );
}

export default function CrewProfile() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { crew: crewId } = useLocalSearchParams<{ crew?: string }>();
  const crew = crewById(crewId);
  const quests = byCrew(crew.name);
  const openChat = () => router.push({ pathname: '/crew-chat', params: { crew: crew.id } });
  // Cast: the typed-routes manifest regenerates on `expo start`; crew-members is new.
  const openMembers = () => router.push({ pathname: '/crew-members', params: { crew: crew.id } } as never);

  // Avatar cluster: show up to 5, overflow into a tappable "+N" that opens members.
  const AVATAR_MAX = 5;
  const shownAvatars = crew.members.slice(0, AVATAR_MAX).map((m) => m.initials);
  const overflow = crew.members.length - shownAvatars.length;

  // Chat preview = the last two messages.
  const preview = crew.chat.slice(-2);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.back}>
          <Feather name="chevron-left" size={24} color={nw.color.cream} />
        </Pressable>
        <Text style={styles.headerTitle}>Crew</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.name}>{crew.name}</Text>
        <Text style={styles.meta}>
          {crew.memberCount} of {crew.capacity} members · {crew.formed}
        </Text>

        {/* Avatar cluster — tappable, opens the full member list (incl. +N overflow) */}
        <Pressable
          onPress={openMembers}
          hitSlop={8}
          style={styles.avatarCluster}
          accessibilityRole="button"
          accessibilityLabel="View all crew members">
          <Avatars
            items={shownAvatars}
            more={overflow > 0 ? `+${overflow}` : undefined}
            size={38}
            ring={nw.color.base}
          />
          <Feather name="chevron-right" size={18} color={nw.color.sage} style={{ marginLeft: 6 }} />
        </Pressable>

        {/* CREW CHAT — always accessible here */}
        <Text style={styles.sectionLabel}>CREW CHAT</Text>
        <Pressable style={styles.chatCard} onPress={openChat}>
          {preview.map((m) => (
            <View key={m.id} style={styles.previewRow}>
              <Text style={styles.previewAuthor} numberOfLines={1}>
                {m.system ? 'Aventure' : m.you ? 'You' : m.name}
              </Text>
              <Text style={styles.previewTxt} numberOfLines={1}>
                {m.text}
              </Text>
            </View>
          ))}
          <View style={styles.chatOpen}>
            <View style={styles.chatIcon}>
              <Feather name="message-circle" size={15} color={nw.color.emberInk} />
            </View>
            <Text style={styles.chatOpenTxt}>Open crew chat</Text>
            <Feather name="arrow-right" size={16} color={nw.color.ember} />
          </View>
        </Pressable>

        {/* Quests — mirrors the Home "Your quests" strip, scoped to this crew */}
        <Text style={styles.sectionLabel}>QUESTS</Text>
        {quests.length > 0 ? (
          <View style={{ gap: 12 }}>
            {quests.map((q) => (
              <QuestListCard key={q.id} quest={q} />
            ))}
          </View>
        ) : (
          <View style={styles.emptyQuests}>
            <Text style={styles.emptyTxt}>No active quests. Start one below.</Text>
          </View>
        )}

        {/* Quest history — each finished quest opens its recap */}
        <Text style={styles.sectionLabel}>QUEST HISTORY</Text>
        <View style={styles.card}>
          {crew.history.map((q, i) => (
            <Pressable
              key={q}
              style={[styles.historyRow, i > 0 && styles.historyDivider]}
              onPress={() => router.push('/memory-and-recap')}>
              <Text style={styles.historyTxt}>{q}</Text>
              <Feather name="chevron-right" size={16} color={nw.color.sage} />
            </Pressable>
          ))}
        </View>

        <View style={{ marginTop: 26, gap: 12 }}>
          <WarmButton label="Start a quest" icon="star" onPress={() => router.push('/quest-initiated')} />
          <WarmButton label="Invite friends" icon="user-plus" variant="ghost" onPress={() => router.push('/invite-screen')} />
          <WarmButton label="Crew settings" icon="settings" variant="ghost" onPress={() => router.push('/crew-settings')} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  back: { width: 24, alignItems: 'flex-start' },
  headerTitle: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.cream },

  content: { paddingHorizontal: 22, paddingBottom: 44 },
  name: { fontFamily: nw.font.serif, fontSize: 28, lineHeight: 33, color: nw.color.cream, marginTop: 8 },
  meta: { fontFamily: nw.font.body, fontSize: 14, color: nw.color.sage, marginTop: 6 },
  avatarCluster: { flexDirection: 'row', alignItems: 'center', marginTop: 18, alignSelf: 'flex-start' },

  sectionLabel: {
    fontFamily: nw.font.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: nw.color.sage,
    marginTop: 28,
    marginBottom: 12,
  },

  chatCard: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 16,
  },
  previewRow: { flexDirection: 'row', gap: 8, marginBottom: 8, alignItems: 'baseline' },
  previewAuthor: { width: 62, fontFamily: nw.font.bodyBold, fontSize: 13, color: nw.color.cream },
  previewTxt: { flex: 1, fontFamily: nw.font.body, fontSize: 13, color: nw.color.creamDim },
  chatOpen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: nw.color.line,
  },
  chatIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: nw.color.ember,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatOpenTxt: { flex: 1, fontFamily: nw.font.bodyBold, fontSize: 14.5, color: nw.color.ember },

  emptyQuests: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderStyle: 'dashed',
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  emptyTxt: { fontFamily: nw.font.body, fontSize: 13.5, color: nw.color.sage },

  card: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 16,
  },
  historyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  historyDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: nw.color.line },
  historyTxt: { flex: 1, fontFamily: nw.font.body, fontSize: 14.5, color: nw.color.creamDim },

  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, height: 52, borderRadius: 14 },
  btnPrimary: { backgroundColor: nw.color.ember },
  btnGhost: { backgroundColor: 'transparent', borderWidth: StyleSheet.hairlineWidth, borderColor: nw.color.line },
  btnTxt: { fontFamily: nw.font.bodyBold, fontSize: 15 },
});
