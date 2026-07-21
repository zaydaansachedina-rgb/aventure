/**
 * Shared "Your crews" list (Nature × Warm) — used by the idle and scheduled Home
 * states so the crew rows stay identical. Each row → the crew page.
 */
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SectionLabel } from '@/components/home/parts';
import { HOME } from '@/components/home/content';
import { crewByName } from '@/data/crews';
import { nw } from '@/theme/natureWarm';

export function CrewList({ label = 'YOUR CREWS' }: { label?: string }) {
  const router = useRouter();
  return (
    <>
      <SectionLabel>{label}</SectionLabel>
      <View style={styles.list}>
        {HOME.crews.map((c) => {
          const waiting = c.status === 'waiting';
          return (
            <Pressable
              key={c.name}
              style={styles.row}
              onPress={() => router.push({ pathname: '/crew-profile', params: { crew: crewByName(c.name)?.id ?? '' } })}>
              <View style={[styles.dot, { backgroundColor: waiting ? nw.color.ember : nw.color.sage }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{c.name}</Text>
                <Text style={styles.detail}>{c.detail}</Text>
              </View>
              <View
                style={[
                  styles.chip,
                  { backgroundColor: waiting ? 'rgba(232,150,90,0.14)' : 'rgba(159,179,154,0.12)' },
                ]}>
                <Text style={{ color: waiting ? nw.color.ember : nw.color.sage, fontFamily: nw.font.bodyMed, fontSize: 11.5 }}>
                  {c.chip}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    padding: 16,
  },
  dot: { width: 9, height: 9, borderRadius: 5, marginRight: 13 },
  name: { fontFamily: nw.font.bodyBold, fontSize: 15.5, color: nw.color.cream },
  detail: { fontFamily: nw.font.body, fontSize: 12.5, color: nw.color.creamDim, marginTop: 3 },
  chip: { paddingHorizontal: 11, height: 26, borderRadius: nw.radius.pill, alignItems: 'center', justifyContent: 'center' },
});
