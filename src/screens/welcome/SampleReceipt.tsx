import { useEffect, useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Perforation, Stamp, Strip, StripLine, Txt, useReduceMotion } from '@/design';
import { t } from '@/i18n/texts';
import { ShopName } from '@/screens/expenses/ShopName';

const rise = 1_400;

/**
 * What the app does, as a picture: a receipt comes out of the machine once, with its marker and its stamp. It says nothing that
 * the text beside it does not say, so a screen reader passes it by.
 */
export function SampleReceipt() {
  const still = useReduceMotion();
  const [height, setHeight] = useState(0);
  const [stamped, setStamped] = useState(still);
  const up = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!height || still) return;
    up.value = withTiming(1, { duration: rise, easing: Easing.out(Easing.cubic) });
    const timer = setTimeout(() => setStamped(true), rise + 250);
    return () => clearTimeout(timer);
  }, [height, still, up]);
  const moving = useAnimatedStyle(() => ({
    opacity: height ? 1 : 0,
    transform: [{ translateY: (1 - up.value) * height }],
  }));
  const { shop, place, items, category, purpose } = t.welcome.receipt;
  const prices = [600, 900, 350];
  return (
    <View
      aria-hidden
      style={{ flex: 1, justifyContent: 'flex-end', overflow: 'hidden', pointerEvents: 'none' }}
    >
      <Animated.View
        onLayout={(event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height)}
        style={moving}
      >
        <Strip edge="both">
          <ShopName name={shop} />
          <Txt variant="print-small" tone="muted" align="center">
            {place}
          </Txt>
          <Perforation />
          {items.map((item, at) => (
            <StripLine key={item} label={item} amount={prices[at]!} />
          ))}
          <StripLine label={t.capture.total} amount={1850} strong />
          <StripLine label={t.capture.vat} value="0.88" print />
          <Perforation />
          <StripLine label={t.capture.category} value={category} unsure={t.field.unsureAloud} />
          <StripLine label={t.capture.purpose} value={purpose} />
          <View style={{ height: 104, alignItems: 'center', justifyContent: 'center' }}>
            {stamped ? <Stamp label={t.stamp.paid} note="28.12.2026" animate /> : null}
          </View>
        </Strip>
      </Animated.View>
    </View>
  );
}
