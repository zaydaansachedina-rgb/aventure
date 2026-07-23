import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';
import { AppHeader, Button, Screen, Txt } from '@/components/ui';
import { lightPalette } from '@/constants/theme';

/**
 * On-brand placeholder used by screens that are scaffolded but not yet fully
 * designed. Every one is a real, editable route — flesh them out in place.
 */
export function Placeholder({
  title,
  note,
  icon = 'compass',
  cta,
  onCta,
  back = true,
}: {
  title: string;
  note?: string;
  icon?: keyof typeof Feather.glyphMap;
  cta?: string;
  onCta?: () => void;
  back?: boolean;
}) {
  return (
    <Screen>
      <AppHeader wordmark={false} title={title} back={back} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: lightPalette.border,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 22,
          }}>
          <Feather name={icon} size={30} color={lightPalette.textMuted} />
        </View>
        <Txt variant="section" style={{ textAlign: 'center' }}>{title}</Txt>
        {note && (
          <Txt variant="secondary" color={lightPalette.textMuted} style={{ textAlign: 'center', marginTop: 10, maxWidth: 300 }}>
            {note}
          </Txt>
        )}
        {cta && <Button label={cta} onPress={onCta} style={{ marginTop: 28, width: 240 }} />}
      </View>
    </Screen>
  );
}
