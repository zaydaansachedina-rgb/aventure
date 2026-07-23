/**
 * Payment methods — saved methods list (one mock card by default), an "Add payment
 * method" row, and an empty state when none are saved. This screen intentionally
 * does NOT collect or store real card data: "Add" is a clearly stubbed integration
 * point where a PCI-compliant provider (Stripe, etc.) would present its own sheet.
 */
import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { AppHeader, Card, Screen, Txt } from '@/components/ui';
import { lightPalette } from '@/constants/theme';

type SavedCard = { id: string; brand: string; last4: string; exp: string };

const MOCK_CARDS: SavedCard[] = [{ id: 'card-1', brand: 'Visa', last4: '4242', exp: '08/27' }];

export default function PaymentMethods() {
  const [cards, setCards] = useState<SavedCard[]>(MOCK_CARDS);

  // STUB: a real integration hands off to the payment provider's own secure card
  // sheet and stores only the returned token/last4 — never raw card data here.
  const addPaymentMethod = () => {
    Alert.alert(
      'Add payment method',
      'This is where the payment provider’s secure card sheet would open. Card entry is not built in this demo.',
      [{ text: 'OK' }],
    );
  };

  return (
    <Screen>
      <AppHeader wordmark={false} title="Payment methods" back />
      <Screen scroll contentStyle={{ padding: 20, paddingBottom: 40 }}>
        {cards.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Feather name="credit-card" size={24} color={lightPalette.textMuted} />
            </View>
            <Txt variant="crew" style={{ marginTop: 14 }}>No payment methods</Txt>
            <Txt variant="secondary" color={lightPalette.textMuted} style={{ textAlign: 'center', marginTop: 8, maxWidth: 280 }}>
              Add a card to split quest costs with your crew.
            </Txt>
          </View>
        ) : (
          <Card style={{ padding: 0 }}>
            {cards.map((c, i) => (
              <View key={c.id} style={[styles.cardRow, i > 0 && styles.divider]}>
                <View style={styles.brandBadge}>
                  <Feather name="credit-card" size={18} color={lightPalette.textPrimary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt variant="body" style={{ fontSize: 15 }}>{c.brand} ···· {c.last4}</Txt>
                  <Txt variant="caption" color={lightPalette.textMuted} style={{ marginTop: 2 }}>Expires {c.exp}</Txt>
                </View>
                <Pressable
                  hitSlop={10}
                  onPress={() =>
                    Alert.alert('Remove card', `Remove ${c.brand} ending ${c.last4}?`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Remove', style: 'destructive', onPress: () => setCards((prev) => prev.filter((x) => x.id !== c.id)) },
                    ])
                  }>
                  <Feather name="trash-2" size={18} color={lightPalette.textMuted} />
                </Pressable>
              </View>
            ))}
          </Card>
        )}

        <Pressable style={styles.addRow} onPress={addPaymentMethod}>
          <Feather name="plus" size={18} color={lightPalette.textPrimary} style={{ marginRight: 12 }} />
          <Txt variant="body" color={lightPalette.textPrimary} style={{ flex: 1, fontSize: 15 }}>Add payment method</Txt>
          <Feather name="chevron-right" size={18} color={lightPalette.textMuted} />
        </Pressable>
      </Screen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16 },
  divider: { borderTopWidth: 0.5, borderTopColor: lightPalette.border },
  brandBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: lightPalette.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingHorizontal: 16,
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: lightPalette.border,
    borderStyle: 'dashed',
    backgroundColor: lightPalette.surface,
  },
  empty: { alignItems: 'center', paddingTop: 40, paddingBottom: 20 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: lightPalette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
