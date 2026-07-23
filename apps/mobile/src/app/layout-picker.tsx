/**
 * Layout Picker — scrollable preview of the 10 Home-screen layout concepts.
 * Throwaway/dev screen. FlatList virtualizes so scroll stays smooth with full
 * mockups. Delete this route + the `components/layout-lab` folder to remove.
 *
 * View it at the `/layout-picker` route.
 */
import { StatusBar } from 'expo-status-bar';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LAYOUTS } from '@/components/layout-lab';
import { nw } from '@/components/layout-lab/theme';

const LABEL_H = 52;

export default function LayoutPicker() {
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const MOCK_H = Math.max(620, Math.round(height * 0.84));
  const ITEM_H = LABEL_H + MOCK_H + 16;

  return (
    <View style={{ flex: 1, backgroundColor: nw.color.baseDeep }}>
      <StatusBar style="dark" />
      <FlatList
        data={LAYOUTS}
        keyExtractor={(it) => String(it.n)}
        contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: insets.bottom + 28 }}
        showsVerticalScrollIndicator={false}
        getItemLayout={(_, index) => ({ length: ITEM_H, offset: ITEM_H * index, index })}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        windowSize={3}
        removeClippedSubviews
        renderItem={({ item }) => {
          const C = item.Component;
          return (
            <View style={{ height: ITEM_H }}>
              <View style={[styles.label, { height: LABEL_H }]}>
                <Text style={styles.labelTxt}>
                  {item.n} · {item.name}
                </Text>
                <Pressable
                  style={styles.use}
                  onPress={() => console.log('Layout selected:', `${item.n} · ${item.name}`)}>
                  <Text style={styles.useTxt}>Use this one</Text>
                </Pressable>
              </View>
              <View style={{ height: MOCK_H, width, overflow: 'hidden' }}>
                <C />
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    backgroundColor: nw.color.baseDeep,
  },
  labelTxt: { fontFamily: nw.font.serifMid, fontSize: 16, color: nw.color.cream },
  use: {
    backgroundColor: 'rgba(232,85,127,0.16)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.ember,
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  useTxt: { fontFamily: nw.font.bodyBold, fontSize: 13, color: nw.color.ember },
});
