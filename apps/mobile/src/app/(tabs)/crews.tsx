/**
 * Crews tab — all the user's crews. Tap a crew → its crew page (chat, quests,
 * members, history). Nature × Warm.
 */
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatars } from '@/components/home/parts';
import { WarmHeader, WarmScreen } from '@/components/warm';
import { CREWS } from '@/data/crews';
import { nw } from '@/theme/natureWarm';

export default function Crews() {
  const router = useRouter();
  return (
    <WarmScreen>
      <WarmHeader title="Crews" subtitle="Your people, and the nights you plan together." />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {CREWS.map((c) => (
          <Pressable
            key={c.id}
            style={styles.card}
            onPress={() => router.push({ pathname: '/crew-profile', params: { crew: c.id } })}>
            <View style={styles.cardHead}>
              <Text style={styles.name}>{c.name}</Text>
              <Feather name="chevron-right" size={18} color={nw.color.sage} />
            </View>
            <Text style={styles.blurb}>{c.blurb}</Text>
            <View style={styles.foot}>
              <Avatars items={c.members.map((m) => m.initials)} size={28} ring={nw.color.surface} />
              <Text style={styles.count}>
                {c.memberCount} of {c.capacity} members
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </WarmScreen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingTop: 6, paddingBottom: 40 },
  card: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 18,
    marginBottom: 14,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontFamily: nw.font.serifMid, fontSize: 19, color: nw.color.cream, flex: 1, marginRight: 12 },
  blurb: { fontFamily: nw.font.body, fontSize: 13, color: nw.color.creamDim, marginTop: 6 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  count: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.sage },
});
