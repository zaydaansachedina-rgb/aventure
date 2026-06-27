import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppHeader, Button, Card, Screen, Txt } from '@/components/ui';
import { Fonts, palette } from '@/constants/theme';

const TABS = ['Now', 'Full quest', 'Crew chat'];

export default function QuestCommand() {
  const [tab, setTab] = useState(0);
  return (
    <Screen>
      <AppHeader wordmark={false} title="Quest" back />
      {/* segmented control */}
      <View style={{ flexDirection: 'row', padding: 16, gap: 8 }}>
        {TABS.map((t, i) => (
          <Pressable
            key={t}
            onPress={() => setTab(i)}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 100,
              alignItems: 'center',
              backgroundColor: tab === i ? palette.secondary : palette.divider,
            }}>
            <Txt variant="caption" color={tab === i ? palette.white : palette.muted} style={{ fontFamily: Fonts.bodyMedium }}>
              {t}
            </Txt>
          </Pressable>
        ))}
      </View>

      <Screen scroll contentStyle={{ padding: 20, paddingBottom: 40 }}>
        {tab === 0 && (
          <View>
            <Txt variant="label" color={palette.muted}>Current stop</Txt>
            <Txt variant="section" style={{ marginTop: 8 }}>Cocktails at The Cloak Bar</Txt>
            <Card style={{ marginTop: 16 }}>
              <Txt variant="secondary" color={palette.muted}>Reservation</Txt>
              <Txt variant="body" style={{ marginTop: 4 }}>Table for 6 · 8:00 PM</Txt>
              <Txt variant="secondary" color={palette.muted} style={{ marginTop: 12 }}>Confirmation</Txt>
              <Txt variant="body" style={{ marginTop: 4 }}>#AVTR-4821</Txt>
            </Card>
            <Button label="Navigate" icon="navigation" style={{ marginTop: 18 }} />
          </View>
        )}
        {tab === 1 && (
          <View>
            {['Cocktails at The Cloak Bar', 'Dinner at Gusto 101', 'Late-night arcade'].map((s, i) => (
              <Card key={s} style={{ marginBottom: 12, borderColor: i === 0 ? palette.primary : palette.divider, borderWidth: i === 0 ? 1.5 : 0.5 }}>
                <Txt variant="caption" color={i === 0 ? palette.primary : palette.muted}>
                  {i === 0 ? 'NOW' : `STOP ${i + 1}`}
                </Txt>
                <Txt variant="crew" style={{ marginTop: 4 }}>{s}</Txt>
              </Card>
            ))}
          </View>
        )}
        {tab === 2 && (
          <View>
            {[
              ['KA', 'omw, 5 mins out'],
              ['JP', 'grabbing the table'],
              ['ZM', 'first round on me 🍸'],
            ].map(([who, msg]) => (
              <View key={who} style={{ flexDirection: 'row', marginBottom: 14, alignItems: 'flex-start' }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: palette.avB, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                  <Txt variant="caption" color={palette.white}>{who}</Txt>
                </View>
                <View style={{ backgroundColor: palette.card, borderWidth: 0.5, borderColor: palette.divider, borderRadius: 14, padding: 12, flex: 1 }}>
                  <Txt variant="body" style={{ fontSize: 15 }}>{msg}</Txt>
                </View>
              </View>
            ))}
          </View>
        )}
      </Screen>
    </Screen>
  );
}
