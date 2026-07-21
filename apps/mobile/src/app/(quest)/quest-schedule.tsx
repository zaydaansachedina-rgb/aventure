/**
 * Quest flow — "When's this happening?" Inserted AFTER the vote, BEFORE paying.
 * The crew locks a start date + time (required) and an optional end time; a meetup
 * spot + time is auto-generated ~20 min before the first stop so nobody arrives
 * alone. Nature × Warm, native RN date/time pickers.
 *
 * Web→RN: HTML <input type="date"/"time"> → @react-native-community/datetimepicker
 * (native iOS spinner / Android dialog). One field is "active" at a time; iOS shows
 * a spinner panel with Done, Android shows the system dialog and closes on select.
 */
import { Feather } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MEETUP_LEAD_MIN, computeMeetup, fmtDay, fmtTime } from '@/data/quests';
import { nw } from '@/theme/natureWarm';

const QUEST_NAME = 'Speakeasy & Late-Night Eats';
const MEETUP_SPOT = 'Distillery District entrance';
const MEETUP_ADDRESS = 'Distillery District, 55 Mill St, Toronto';

/**
 * Open the native maps app at a place/address. Web→RN: an <a href> to Google Maps
 * becomes RN Linking with a platform scheme (Apple Maps on iOS, geo: on Android),
 * falling back to a universal Google Maps URL.
 */
function openMaps(query: string) {
  const q = encodeURIComponent(query);
  const web = `https://www.google.com/maps/search/?api=1&query=${q}`;
  const url = Platform.select({
    ios: `http://maps.apple.com/?q=${q}`,
    android: `geo:0,0?q=${q}`,
    default: web,
  }) as string;
  Linking.openURL(url).catch(() => Linking.openURL(web));
}

// Sensible default: the coming Saturday at 8:00 PM (required, but pre-filled so
// the crew adjusts rather than starts from nothing).
function defaultStart(): Date {
  const d = new Date();
  const daysToSat = (6 - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + daysToSat);
  d.setHours(20, 0, 0, 0);
  return d;
}

type Active = 'date' | 'startTime' | 'endTime' | null;

export default function QuestSchedule() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [start, setStart] = useState<Date>(defaultStart);
  const [end, setEnd] = useState<Date | null>(null);
  const [active, setActive] = useState<Active>(null);

  const meetup = useMemo(() => computeMeetup(start.getTime(), MEETUP_SPOT), [start]);

  // One handler for all three pickers. Android closes on any interaction; iOS
  // keeps the spinner open (live-updates) until the user taps Done.
  const onChange = (which: Active) => (e: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setActive(null);
    if (e.type === 'dismissed' || !picked) return;
    if (which === 'date') {
      // keep the chosen time-of-day, swap the calendar day
      const next = new Date(start);
      next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
      setStart(next);
    } else if (which === 'startTime') {
      const next = new Date(start);
      next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
      setStart(next);
      if (end && end.getTime() <= next.getTime()) setEnd(null); // end can't precede start
    } else if (which === 'endTime') {
      const next = new Date(start);
      next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
      if (next.getTime() <= start.getTime()) next.setDate(next.getDate() + 1); // rolled past midnight
      setEnd(next);
    }
  };

  const pickerValue = active === 'endTime' ? (end ?? start) : start;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {/* header */}
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.back}>
          <Feather name="chevron-left" size={24} color={nw.color.cream} />
        </Pressable>
        <Text style={styles.headerTitle}>Schedule</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.h1}>When&apos;s this happening?</Text>
        <Text style={styles.sub}>
          Lock a night for <Text style={{ color: nw.color.cream }}>{QUEST_NAME}</Text>. We&apos;ll set a meetup so
          the crew arrives together.
        </Text>

        {/* START DATE */}
        <Text style={styles.fieldLabel}>START DATE</Text>
        <Field
          icon="calendar"
          value={fmtDay(start.getTime())}
          active={active === 'date'}
          onPress={() => setActive(active === 'date' ? null : 'date')}
        />

        {/* START + END TIME */}
        <View style={styles.timeRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>START TIME</Text>
            <Field
              icon="clock"
              value={fmtTime(start.getTime())}
              active={active === 'startTime'}
              onPress={() => setActive(active === 'startTime' ? null : 'startTime')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>END TIME · OPTIONAL</Text>
            {end ? (
              <Field
                icon="clock"
                value={fmtTime(end.getTime())}
                active={active === 'endTime'}
                onClear={() => setEnd(null)}
                onPress={() => setActive(active === 'endTime' ? null : 'endTime')}
              />
            ) : (
              <Pressable
                style={styles.addEnd}
                onPress={() => {
                  const e = new Date(start);
                  e.setHours(e.getHours() + 3);
                  setEnd(e);
                  setActive('endTime');
                }}>
                <Feather name="plus" size={15} color={nw.color.ember} />
                <Text style={styles.addEndTxt}>Add end</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* native picker panel */}
        {active && (
          <View style={styles.pickerPanel}>
            <DateTimePicker
              value={pickerValue}
              mode={active === 'date' ? 'date' : 'time'}
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              minimumDate={active === 'date' ? new Date() : undefined}
              onChange={onChange(active)}
              themeVariant="dark"
              textColor={nw.color.cream}
            />
            {Platform.OS === 'ios' && (
              <Pressable style={styles.doneBtn} onPress={() => setActive(null)}>
                <Text style={styles.doneTxt}>Done</Text>
              </Pressable>
            )}
          </View>
        )}

        {/* AUTO MEETUP */}
        <View style={styles.meetupCard}>
          <View style={styles.meetupIcon}>
            <Feather name="map-pin" size={16} color={nw.color.emberInk} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.meetupLabel}>MEETUP · AUTO-SET</Text>
            <Text style={styles.meetupTxt}>
              Meet at <Text style={styles.meetupStrong}>{meetup.spot}</Text> by{' '}
              <Text style={styles.meetupStrong}>{fmtTime(meetup.at)}</Text>
            </Text>
            <Text style={styles.meetupHint}>{MEETUP_LEAD_MIN} min before the first stop, so nobody arrives alone.</Text>
          </View>
          {/* tap → open the meetup spot in maps */}
          <Pressable
            style={styles.meetupGo}
            hitSlop={8}
            accessibilityLabel="Open meetup spot in maps"
            onPress={() => openMaps(MEETUP_ADDRESS)}>
            <Feather name="arrow-up-right" size={18} color={nw.color.ember} />
          </Pressable>
        </View>
      </ScrollView>

      {/* footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Text style={styles.footerWhen}>
          {fmtDay(start.getTime())} · {fmtTime(start.getTime())}
          {end ? ` – ${fmtTime(end.getTime())}` : ''}
        </Text>
        <Pressable style={styles.cta} onPress={() => router.push('/waiting-room')}>
          <Text style={styles.ctaTxt}>Lock the night</Text>
          <Feather name="arrow-right" size={17} color={nw.color.emberInk} />
        </Pressable>
      </View>
    </View>
  );
}

function Field({
  icon,
  value,
  active,
  onPress,
  onClear,
}: {
  icon: keyof typeof Feather.glyphMap;
  value: string;
  active: boolean;
  onPress: () => void;
  onClear?: () => void;
}) {
  return (
    <Pressable style={[styles.field, active && styles.fieldActive]} onPress={onPress}>
      <Feather name={icon} size={16} color={active ? nw.color.ember : nw.color.sage} />
      <Text style={styles.fieldValue}>{value}</Text>
      {onClear ? (
        <Pressable onPress={onClear} hitSlop={8}>
          <Feather name="x" size={15} color={nw.color.sage} />
        </Pressable>
      ) : (
        <Feather name="chevron-down" size={16} color={nw.color.sage} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: nw.color.base },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  back: { width: 24, alignItems: 'flex-start' },
  headerTitle: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.cream },

  content: { paddingHorizontal: 22, paddingBottom: 24 },
  h1: { fontFamily: nw.font.serif, fontSize: 28, lineHeight: 33, color: nw.color.cream, marginTop: 8 },
  sub: { fontFamily: nw.font.body, fontSize: 14, lineHeight: 20, color: nw.color.creamDim, marginTop: 10 },

  fieldLabel: { fontFamily: nw.font.bodyBold, fontSize: 10.5, letterSpacing: 1.3, color: nw.color.sage, marginTop: 24, marginBottom: 10 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderRadius: nw.radius.tile,
    paddingHorizontal: 15,
    height: 54,
  },
  fieldActive: { borderColor: nw.color.ember },
  fieldValue: { flex: 1, fontFamily: nw.font.bodyMed, fontSize: 15, color: nw.color.cream },

  timeRow: { flexDirection: 'row', gap: 12 },
  addEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(232,150,90,0.3)',
    borderStyle: 'dashed',
    borderRadius: nw.radius.tile,
    height: 54,
  },
  addEndTxt: { fontFamily: nw.font.bodyMed, fontSize: 14, color: nw.color.ember },

  pickerPanel: {
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    marginTop: 14,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  doneBtn: { alignSelf: 'flex-end', paddingHorizontal: 20, paddingVertical: 10 },
  doneTxt: { fontFamily: nw.font.bodyBold, fontSize: 15, color: nw.color.ember },

  meetupCard: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: 'rgba(232,150,90,0.07)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(232,150,90,0.22)',
    borderRadius: nw.radius.card,
    padding: 16,
    marginTop: 28,
  },
  meetupIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: nw.color.ember,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meetupGo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(232,150,90,0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(232,150,90,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  meetupLabel: { fontFamily: nw.font.bodyBold, fontSize: 10, letterSpacing: 1.3, color: nw.color.ember, marginBottom: 6 },
  meetupTxt: { fontFamily: nw.font.body, fontSize: 15, lineHeight: 21, color: nw.color.creamDim },
  meetupStrong: { fontFamily: nw.font.bodyBold, color: nw.color.cream },
  meetupHint: { fontFamily: nw.font.body, fontSize: 12, color: nw.color.sage, marginTop: 8 },

  footer: {
    paddingHorizontal: 22,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: nw.color.line,
    backgroundColor: nw.color.base,
  },
  footerWhen: { fontFamily: nw.font.bodyMed, fontSize: 12.5, color: nw.color.sage, marginBottom: 10, textAlign: 'center' },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: nw.color.ember,
    height: 54,
    borderRadius: 15,
  },
  ctaTxt: { fontFamily: nw.font.bodyBold, fontSize: 16, color: nw.color.emberInk },
});
