import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { Icon } from './icon';
import { Mark } from './mark';
import { Strip } from './paper';
import { useColors, useReduceMotion } from './provider';
import { Ltr, Money, Txt } from './text';
import { time } from './tokens';

/** The company card. Only its last four digits are ever shown. */
export function CardFace({
  last4,
  name,
  small = false,
}: {
  last4: string;
  name: string;
  /** A chip for lists instead of the whole card. */
  small?: boolean;
}) {
  const colors = useColors();
  if (small)
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: 6,
          height: 26,
          paddingHorizontal: 8,
          borderRadius: 7,
          backgroundColor: colors.machine,
        }}
      >
        <Icon name="card" size={15} tone="flamingo" weight={2} />
        <Txt variant="print-small" tone="on-machine">
          {last4}
        </Txt>
      </View>
    );
  return (
    <View
      style={{
        width: '100%',
        maxWidth: 340,
        aspectRatio: 1.6,
        borderRadius: 18,
        padding: 20,
        justifyContent: 'space-between',
        backgroundColor: colors.machine,
        overflow: 'hidden',
      }}
    >
      <View
        aria-hidden
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          end: 0,
          width: 74,
          backgroundColor: colors.flamingo,
        }}
      />
      <Mark size={40} ground={false} />
      <View style={{ gap: 2 }}>
        <Ltr>
          <Txt variant="print-large" tone="on-machine">
            {`•••• ${last4}`}
          </Txt>
        </Ltr>
        <Txt variant="small" tone="machine-muted" lines={1}>
          {name}
        </Txt>
      </View>
    </View>
  );
}

/**
 * A card payment and the receipt it could belong to. `pinned`: the two overlap and the pin holds them. The reasons are short
 * words ("same amount", "1 day apart").
 */
export function Pair({
  card,
  receipt,
  reasons = [],
  pinned = false,
  actions,
}: {
  card: { last4: string; text: string; note: string; amount: number; currency?: string };
  receipt: { shop: string; note: string; amount: number; currency?: string };
  reasons?: readonly string[];
  pinned?: boolean;
  /** Two buttons: "Pin together", "Not this one". */
  actions?: ReactNode;
}) {
  const colors = useColors();
  const still = useReduceMotion();
  const near = useAnimatedStyle(() => ({
    marginTop: withTiming(pinned ? -10 : 10, { duration: still ? 0 : time.pin }),
  }));
  return (
    <View>
      <View
        style={{
          zIndex: pinned ? 0 : 1,
          borderRadius: 14,
          backgroundColor: colors.machine,
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: pinned ? 20 : 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <Icon name="card" size={22} tone="flamingo" />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="print" tone="on-machine" lines={1}>
            {card.text}
          </Txt>
          <Txt variant="small" tone="machine-muted" lines={1}>
            {`${card.last4} · ${card.note}`}
          </Txt>
        </View>
        <Money amount={card.amount} currency={card.currency ?? 'AED'} tone="on-machine" />
      </View>
      <Animated.View style={[{ marginHorizontal: 10 }, near]}>
        <Strip>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icon name={pinned ? 'pin' : 'expense'} size={22} tone={pinned ? 'ok' : 'ink'} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="strong" lines={1} style={{ fontFamily: 'Cairo-700' }}>
                {receipt.shop}
              </Txt>
              <Txt variant="small" tone="muted" lines={1}>
                {receipt.note}
              </Txt>
            </View>
            <Money amount={receipt.amount} currency={receipt.currency ?? 'AED'} />
          </View>
          {reasons.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 10 }}>
              {reasons.map((reason) => (
                <View
                  key={reason}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 8,
                    height: 24,
                    borderRadius: 8,
                    backgroundColor: colors['ok-soft'],
                  }}
                >
                  <Icon name="check" size={13} tone="ok" weight={2.5} />
                  <Txt variant="tiny" tone="ok">
                    {reason}
                  </Txt>
                </View>
              ))}
            </View>
          ) : null}
          {actions ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 12 }}>
              {actions}
            </View>
          ) : null}
        </Strip>
      </Animated.View>
    </View>
  );
}
