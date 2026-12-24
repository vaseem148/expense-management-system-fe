import { type ReactNode, useEffect, useState } from 'react';
import { type DimensionValue, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from './icon';
import type { IconName } from './icons';
import { Strip } from './paper';
import { Button, Roll, TextLink } from './press';
import { useColors, useReduceMotion, useScreen } from './provider';
import { Txt } from './text';

/** One grey line in the place of something that is still coming. */
export function Bone({ width = '100%', height = 14 }: { width?: DimensionValue; height?: number }) {
  const colors = useColors();
  return (
    <View
      style={{ width, height, borderRadius: Math.min(6, height / 2), backgroundColor: colors.line }}
    />
  );
}

/**
 * The shape of the content while it loads. Nothing is shown for 200 ms, so fast answers do not flicker. `label` is read aloud:
 * "Loading".
 */
export function Bones({
  label,
  rows = 4,
  kind = 'rows',
  children,
}: {
  label: string;
  rows?: number;
  /** `rows`: a list on paper. `strip`: a head, a large amount and lines. `none`: your own `Bone`s as children. */
  kind?: 'rows' | 'strip' | 'none';
  children?: ReactNode;
}) {
  const still = useReduceMotion();
  const { wide } = useScreen();
  const [late, setLate] = useState(false);
  const light = useSharedValue(1);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), 200);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (still) return;
    light.value = withRepeat(
      withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    return () => cancelAnimation(light);
  }, [still, light]);
  const pulse = useAnimatedStyle(() => ({ opacity: light.value }));
  const lines = Array.from({ length: rows });
  return (
    <View role="status" aria-label={label} style={{ opacity: late ? 1 : 0 }}>
      <Animated.View aria-hidden style={pulse}>
        {kind === 'none' ? (
          children
        ) : kind === 'strip' ? (
          <Strip>
            <View style={{ gap: 14, alignItems: 'center', paddingVertical: 8 }}>
              <Bone width={120} />
              <Bone width={210} height={36} />
              {lines.map((_, at) => (
                <View
                  key={at}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignSelf: 'stretch',
                  }}
                >
                  <Bone width={`${26 + ((at * 13) % 20)}%`} />
                  <Bone width={72} />
                </View>
              ))}
            </View>
          </Strip>
        ) : (
          <Strip padded={false}>
            {lines.map((_, at) => (
              <View
                key={at}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  height: 64,
                  paddingHorizontal: wide ? 24 : 16,
                }}
              >
                <Bone width={40} height={40} />
                <View style={{ flex: 1, gap: 8 }}>
                  <Bone width={`${44 + ((at * 17) % 30)}%`} />
                  <Bone width={`${26 + ((at * 11) % 22)}%`} height={10} />
                </View>
                <Bone width={64} />
              </View>
            ))}
          </Strip>
        )}
      </Animated.View>
    </View>
  );
}

/** A short blank strip: what will be here, and the button that makes it happen. */
export function Empty({
  icon = 'expense',
  title,
  text,
  action,
  link,
}: {
  icon?: IconName;
  title: string;
  text?: string;
  action?: { label: string; icon?: IconName; onPress: () => void };
  link?: { label: string; onPress: () => void };
}) {
  return (
    <Strip edge="both">
      <View style={{ alignItems: 'center', gap: 10, paddingVertical: 20 }}>
        <Icon name={icon} size={34} tone="muted" weight={1.5} />
        <Txt variant="heading" align="center" style={{ maxWidth: 420 }}>
          {title}
        </Txt>
        {text ? (
          <Txt tone="muted" align="center" style={{ maxWidth: 420 }}>
            {text}
          </Txt>
        ) : null}
        {action ? (
          <View style={{ paddingTop: 6 }}>
            <Button label={action.label} icon={action.icon} onPress={action.onPress} />
          </View>
        ) : null}
        {link ? (
          <View style={{ paddingTop: 4 }}>
            <TextLink label={link.label} onPress={link.onPress} />
          </View>
        ) : null}
      </View>
    </Strip>
  );
}

/** Something did not work: what, why, what to do. Also for "not found" and "not allowed" with their own icon and button. */
export function Problem({
  icon = 'fine',
  title,
  text,
  action,
  code,
}: {
  icon?: IconName;
  /** "This did not load." */
  title: string;
  text?: string;
  /** "Try again", "Back to Home" */
  action?: { label: string; onPress: () => void; busy?: boolean };
  /** The number of the request, only for mistakes of the server. */
  code?: string;
}) {
  return (
    <View role="alert">
      <Strip edge="both">
        <View style={{ alignItems: 'center', gap: 8, paddingVertical: 16 }}>
          <Icon name={icon} size={32} tone={icon === 'fine' ? 'bad' : 'muted'} weight={1.5} />
          <Txt variant="heading" align="center">
            {title}
          </Txt>
          {text ? (
            <Txt tone="muted" align="center" style={{ maxWidth: 440 }}>
              {text}
            </Txt>
          ) : null}
          {action ? (
            <View style={{ paddingTop: 6 }}>
              <Button
                label={action.label}
                kind="quiet"
                busy={action.busy ?? false}
                onPress={action.onPress}
              />
            </View>
          ) : null}
          {code ? (
            <Txt variant="print-small" tone="muted" selectable>
              {code}
            </Txt>
          ) : null}
        </View>
      </Strip>
    </View>
  );
}

/** The way home for somebody who may not see this page: "This page is for finance." */
export function NotAllowed({
  title,
  action,
}: {
  title: string;
  action: { label: string; onPress: () => void };
}) {
  return <Problem icon="lock" title={title} action={action} />;
}

/** One line over the page: no network, the server wakes up, the shared demo company. */
export function NoticeBar({
  text,
  kind = 'machine',
  icon = 'info',
  busy = false,
  action,
}: {
  text: string;
  /** `marker` for what the person should know before going on, `machine` for the rest. */
  kind?: 'machine' | 'marker';
  icon?: IconName;
  /** A turning roll in the place of the icon: something is on its way. */
  busy?: boolean;
  action?: { label: string; onPress: () => void };
}) {
  const colors = useColors();
  const { wide } = useScreen();
  const marker = kind === 'marker';
  const tone = marker ? 'on-marker' : 'on-machine';
  return (
    <View
      role="status"
      {...(marker ? {} : { dataSet: { machine: 'true' } })}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 40,
        paddingHorizontal: wide ? 32 : 16,
        paddingVertical: 8,
        backgroundColor: marker ? colors.marker : colors.machine,
      }}
    >
      {busy ? (
        <Roll size={17} tone={tone} />
      ) : (
        <Icon name={icon} size={18} tone={tone} weight={2} />
      )}
      <Txt variant="small" tone={tone} style={{ flex: 1 }}>
        {text}
      </Txt>
      {action ? (
        <View style={{ alignSelf: 'center' }}>
          <TextLink label={action.label} tone={tone} variant="small" onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}
