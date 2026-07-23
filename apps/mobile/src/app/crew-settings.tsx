import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppHeader, AvatarRow, Button, Card, Screen, SectionLabel, Txt } from '@/components/ui';
import { Fonts, lightPalette, radius } from '@/constants/theme';

type Member = { id: string; initials: string; name: string; color: string; you?: boolean; leader?: boolean };

const MEMBERS: Member[] = [
  { id: 'z', initials: 'ZM', name: 'Zaydaan', color: lightPalette.accent, you: true, leader: true },
  { id: 'k', initials: 'KA', name: 'Kayla', color: lightPalette.success },
  { id: 'j', initials: 'JP', name: 'Jordan', color: lightPalette.textMuted },
  { id: 'm', initials: 'MA', name: 'Maya', color: lightPalette.accent },
  { id: 't', initials: 'TO', name: 'Theo', color: lightPalette.textMuted },
];

const MAJORITY = Math.floor(MEMBERS.length / 2) + 1; // 3 of 5 ends membership

export default function CrewSettings() {
  const router = useRouter();
  // Whether *you* have cast a remove-vote for a member. Votes are anonymous — the
  // UI only ever reflects your own ballot, never who else has voted.
  const [voted, setVoted] = useState<Record<string, boolean>>({});
  // Budget cap ($/person), leader-editable inline via the stepper.
  const [cap, setCap] = useState(80);
  const [editingCap, setEditingCap] = useState(false);

  function toggleVote(id: string) {
    setVoted((v) => ({ ...v, [id]: !v[id] }));
  }

  return (
    <Screen scroll contentStyle={{ paddingBottom: 40 }}>
      <AppHeader wordmark={false} title="Crew settings" back />
      <View style={{ padding: 24 }}>
        {/* Members + anonymous vote-to-remove */}
        <SectionLabel>Members</SectionLabel>
        <Card style={{ padding: 0 }}>
          {MEMBERS.map((m, i) => (
            <View key={m.id} style={[styles.row, i > 0 && styles.divider]}>
              <AvatarRow size={34} members={[{ initials: m.initials, color: m.color, ring: 'idle' }]} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt variant="crew" style={{ fontSize: 15 }}>
                  {m.name}{m.you ? ' (you)' : ''}
                </Txt>
                {m.leader && (
                  <Txt
                    variant="caption"
                    color={lightPalette.textMuted}
                    style={{ marginTop: 2, fontFamily: Fonts.bodyMedium }}>
                    Crew Leader
                  </Txt>
                )}
              </View>
              {!m.you && (
                <Pressable onPress={() => toggleVote(m.id)} hitSlop={8} style={styles.voteBtn}>
                  <Feather
                    name={voted[m.id] ? 'check' : 'user-x'}
                    size={15}
                    color={voted[m.id] ? lightPalette.success : lightPalette.textMuted}
                  />
                  <Txt
                    variant="caption"
                    color={voted[m.id] ? lightPalette.success : lightPalette.textMuted}
                    style={{ marginLeft: 6, fontFamily: Fonts.bodyMedium }}>
                    {voted[m.id] ? 'Vote cast' : 'Remove'}
                  </Txt>
                </Pressable>
              )}
            </View>
          ))}
        </Card>
        <Txt variant="caption" color={lightPalette.textMuted} style={{ marginTop: 10 }}>
          {`Votes to remove are anonymous. No one sees who voted. ${MAJORITY} of ${MEMBERS.length} ends membership.`}
        </Txt>

        {/* Budget cap — leader-controlled */}
        <View style={{ marginTop: 28 }}>
          <SectionLabel>Budget</SectionLabel>
        </View>
        <Card>
          <Pressable style={styles.capRow} onPress={() => setEditingCap((e) => !e)}>
            <View style={{ flex: 1 }}>
              <Txt variant="crew" style={{ fontSize: 15 }}>Budget cap</Txt>
              <Txt variant="caption" color={lightPalette.textMuted} style={{ marginTop: 2 }}>
                Set by the Crew Leader · ${cap} / person
              </Txt>
            </View>
            <Feather name={editingCap ? 'chevron-up' : 'chevron-down'} size={20} color={lightPalette.textMuted} />
          </Pressable>
          {editingCap && (
            <View style={styles.capEditor}>
              <Pressable
                onPress={() => setCap((c) => Math.max(20, c - 10))}
                disabled={cap <= 20}
                hitSlop={8}
                style={[styles.stepBtn, cap <= 20 && { opacity: 0.4 }]}>
                <Feather name="minus" size={18} color={lightPalette.textPrimary} />
              </Pressable>
              <View style={styles.capValueWrap}>
                <Txt variant="section" style={{ fontFamily: Fonts.displayBold }}>{`$${cap}`}</Txt>
                <Txt variant="caption" color={lightPalette.textMuted}>per person</Txt>
              </View>
              <Pressable
                onPress={() => setCap((c) => Math.min(500, c + 10))}
                disabled={cap >= 500}
                hitSlop={8}
                style={[styles.stepBtn, cap >= 500 && { opacity: 0.4 }]}>
                <Feather name="plus" size={18} color={lightPalette.textPrimary} />
              </Pressable>
            </View>
          )}
        </Card>

        {/* Governance rules */}
        <View style={{ marginTop: 28 }}>
          <SectionLabel>How this crew works</SectionLabel>
        </View>
        <Card>
          {[
            'Quests are decided by majority vote. Ties go to the cheaper option. The Crew Leader has no extra say.',
            'The Crew Leader can start a quest and set the budget cap.',
            'Any member can anonymously vote to remove another. Majority rules.',
          ].map((line, i) => (
            <View key={i} style={[styles.ruleRow, i > 0 && { marginTop: 14 }]}>
              <Feather name="check" size={16} color={lightPalette.success} style={{ marginTop: 3 }} />
              <Txt variant="secondary" style={{ flex: 1, marginLeft: 10 }}>{line}</Txt>
            </View>
          ))}
        </Card>

        <Button
          label="Leave crew"
          icon="log-out"
          variant="ghost"
          style={{ marginTop: 28 }}
          onPress={() => router.replace('/')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 },
  divider: { borderTopWidth: 0.5, borderTopColor: lightPalette.border },
  voteBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingHorizontal: 6 },
  capRow: { flexDirection: 'row', alignItems: 'center' },
  capEditor: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 16,
    borderTopWidth: 0.5,
    borderTopColor: lightPalette.border,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: lightPalette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  capValueWrap: { alignItems: 'center' },
  ruleRow: { flexDirection: 'row', alignItems: 'flex-start' },
});
