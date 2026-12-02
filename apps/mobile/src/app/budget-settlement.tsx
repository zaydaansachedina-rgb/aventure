import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppHeader, Button, Card, Screen, SectionLabel, Txt } from '@/components/ui';
import { Fonts, lightPalette, radius } from '@/constants/theme';
import { CREW_SERVICE_FEE_PCT, serviceFee } from '@/lib/pricing';

// Everything below reconciles: escrow = spend + fee + refund. The fee rate is
// shared with the budget picker through lib/pricing.

const QUEST = { name: 'Sunset Kayak & Tacos', date: 'May 24, 2026' };

// Your personal share of the crew escrow.
const ESCROW = 64.2;

// Where the money actually went. Venues are paid directly by Aventure.
const VENUE_ITEMS = [
  { label: 'Rooftop tacos & drinks', amount: 31.0, icon: 'coffee' as const },
  { label: 'Sunset kayak rental', amount: 18.0, icon: 'anchor' as const },
];
const VENUE_SPEND = VENUE_ITEMS.reduce((sum, l) => sum + l.amount, 0);

type LineItem = {
  label: string;
  amount: number;
  icon: 'coffee' | 'anchor' | 'shield';
  nonRefundable?: boolean;
};

const LINE_ITEMS: LineItem[] = [
  ...VENUE_ITEMS,
  {
    label: `Aventure service fee · ${CREW_SERVICE_FEE_PCT}%`,
    amount: serviceFee(VENUE_SPEND),
    icon: 'shield' as const,
    nonRefundable: true,
  },
];

const SPENT = LINE_ITEMS.reduce((sum, l) => sum + l.amount, 0);
const REFUND = ESCROW - SPENT;

const money = (n: number) => `$${n.toFixed(2)}`;

export default function BudgetSettlement() {
  const router = useRouter();
  return (
    <Screen scroll contentStyle={{ paddingBottom: 40 }}>
      <AppHeader wordmark={false} title="Settlement" back />
      <View style={{ padding: 24 }}>
        <Txt variant="section">All settled</Txt>
        <Txt variant="secondary" color={lightPalette.textMuted} style={{ marginTop: 6 }}>
          {QUEST.name} · {QUEST.date}
        </Txt>

        {/* Refund hero */}
        <Card style={styles.hero}>
          <Txt variant="label" color={lightPalette.success} style={{ marginBottom: 8 }}>
            Coming back to you
          </Txt>
          <Txt style={styles.heroAmount}>{money(REFUND)}</Txt>
          <View style={styles.heroNote}>
            <Feather name="credit-card" size={14} color={lightPalette.textMuted} />
            <Txt variant="secondary" color={lightPalette.textMuted} style={{ marginLeft: 8 }}>
              Refunded to Visa ·· 4242
            </Txt>
          </View>
          <View style={styles.timing}>
            <Feather name="clock" size={13} color={lightPalette.success} />
            <Txt variant="caption" color={lightPalette.success} style={{ marginLeft: 6 }}>
              Lands in 2–5 business days via Stripe
            </Txt>
          </View>
        </Card>

        {/* Breakdown */}
        <View style={{ marginTop: 26 }}>
          <SectionLabel>Where your money went</SectionLabel>
        </View>
        <Card style={{ padding: 0 }}>
          <Row label="You paid into escrow" amount={money(ESCROW)} strong />
          {LINE_ITEMS.map((l) => (
            <Row
              key={l.label}
              icon={l.icon}
              label={l.label}
              amount={`– ${money(l.amount)}`}
              sub={l.nonRefundable ? 'Non-refundable' : undefined}
              indent
            />
          ))}
          <Row label="Total spent" amount={money(SPENT)} divider />
          <Row
            label="Refunded to your card"
            amount={money(REFUND)}
            strong
            accent
            divider
          />
        </Card>

        {/* Reassurance */}
        <View style={styles.assure}>
          <Feather name="check-circle" size={16} color={lightPalette.success} />
          <Txt variant="secondary" color={lightPalette.textMuted} style={{ flex: 1, marginLeft: 10 }}>
            Aventure pays every venue directly. You never settle up with your crew. Unspent
            budget always comes straight back to the card you paid with.
          </Txt>
        </View>

        <Button label="Done" style={{ marginTop: 28 }} onPress={() => router.replace('/')} />
      </View>
    </Screen>
  );
}

function Row({
  label,
  amount,
  icon,
  sub,
  strong,
  accent,
  indent,
  divider,
}: {
  label: string;
  amount: string;
  icon?: keyof typeof Feather.glyphMap;
  sub?: string;
  strong?: boolean;
  accent?: boolean;
  indent?: boolean;
  divider?: boolean;
}) {
  return (
    <View style={[styles.row, divider && styles.rowDivider]}>
      {icon && (
        <View style={styles.rowIcon}>
          <Feather name={icon} size={15} color={lightPalette.textMuted} />
        </View>
      )}
      <View style={{ flex: 1, paddingLeft: indent && !icon ? 12 : 0 }}>
        <Txt
          variant={strong ? 'crew' : 'body'}
          color={lightPalette.textPrimary}
          style={{ fontSize: strong ? 16 : 15 }}>
          {label}
        </Txt>
        {sub && (
          <Txt variant="caption" color={lightPalette.textMuted} style={{ marginTop: 2 }}>
            {sub}
          </Txt>
        )}
      </View>
      <Txt
        variant={strong ? 'crew' : 'body'}
        color={accent ? lightPalette.success : lightPalette.textPrimary}
        style={{ fontSize: strong ? 16 : 15 }}>
        {amount}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginTop: 22,
    alignItems: 'center',
    paddingVertical: 26,
    borderColor: lightPalette.success,
    borderWidth: 1,
  },
  heroAmount: {
    fontFamily: Fonts.displayBold,
    fontSize: 44,
    lineHeight: 50,
    color: lightPalette.textPrimary,
  },
  heroNote: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  timing: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    backgroundColor: lightPalette.background,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  rowDivider: { borderTopWidth: 0.5, borderTopColor: lightPalette.border },
  rowIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: lightPalette.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  assure: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 20,
    paddingHorizontal: 4,
  },
});
