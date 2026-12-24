import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Icon } from './icon';
import type { IconName } from './icons';
import { linkTo } from './link';
import { useColors, useDesign, useReduceMotion, useScreen } from './provider';
import { Txt } from './text';
import { type ColorName, radius, size as sizes } from './tokens';

/** The turning roll of paper: something is on its way. */
export function Roll({ size = 20, tone = 'ink' }: { size?: number; tone?: ColorName }) {
  const colors = useColors();
  const still = useReduceMotion();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    turn.value = withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1);
    return () => cancelAnimation(turn);
  }, [still, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  return (
    <Animated.View aria-hidden style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M12 3a9 9 0 1 1-8.5 6M12 9a3 3 0 1 0 0.01 0"
          fill="none"
          stroke={colors[tone]}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
}

export type ButtonKind = 'primary' | 'quiet' | 'plain' | 'danger' | 'machine' | 'machine-quiet';

type ButtonLook = { ground?: ColorName; press?: ColorName; ink: ColorName; border?: ColorName };

const kinds: Record<ButtonKind, ButtonLook> = {
  primary: { ground: 'primary', press: 'primary-press', ink: 'on-primary' },
  quiet: { ground: 'paper', press: 'sunken', ink: 'ink', border: 'edge' },
  plain: { press: 'sunken', ink: 'ink' },
  danger: { ground: 'paper', press: 'bad-soft', ink: 'bad', border: 'bad' },
  machine: { ground: 'flamingo', press: 'flamingo-press', ink: 'on-flamingo' },
  'machine-quiet': { press: 'machine-line', ink: 'on-machine', border: 'machine-muted' },
};

export type ButtonProps = {
  /** A verb that says what happens: "Approve AED 2,310.00". */
  label: string;
  /** What the screen reader says when the label had to be short. It begins with the words of the label. */
  aloud?: string;
  onPress?: () => void;
  /** `machine` and `machine-quiet` are for the black bar, the others for paper. */
  kind?: ButtonKind;
  size?: 'normal' | 'small';
  icon?: IconName;
  /** The label stays, a roll turns, nothing can be pressed twice. */
  busy?: boolean;
  disabled?: boolean;
  /** Why it is off, in one sentence. Stands below the button and is read aloud. */
  reason?: string;
  /** The key that does the same, shown on wide screens. */
  kbd?: string;
  /** Fills the width that is there. */
  grow?: boolean;
};

export function Button({
  label,
  aloud = label,
  onPress,
  kind = 'primary',
  size = 'normal',
  icon,
  busy = false,
  disabled = false,
  reason,
  kbd,
  grow = false,
}: ButtonProps) {
  const colors = useColors();
  const { wide } = useScreen();
  const still = useReduceMotion();
  const [over, setOver] = useState(false);
  const look = kinds[kind];
  const off = disabled || busy;
  const machine = kind.startsWith('machine');
  const small = size === 'small';
  return (
    <View style={[{ gap: 6 }, grow ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 } : null]}>
      <Pressable
        role="button"
        aria-label={aloud}
        aria-disabled={off || undefined}
        aria-busy={busy || undefined}
        accessibilityHint={disabled ? reason : undefined}
        disabled={off}
        onPress={onPress}
        onHoverIn={() => setOver(true)}
        onHoverOut={() => setOver(false)}
        hitSlop={small ? 6 : 0}
        style={({ pressed }) => ({
          minHeight: small ? sizes.small : sizes.control,
          borderRadius: small ? 11 : radius.button,
          paddingHorizontal: small ? 14 : 20,
          paddingVertical: small ? 6 : 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          borderWidth: look.border ? 1.5 : 0,
          borderColor: look.border ? colors[look.border] : 'transparent',
          backgroundColor:
            !off && (pressed || over) && look.press
              ? colors[look.press]
              : look.ground
                ? colors[look.ground]
                : 'transparent',
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed && !still ? 0.98 : 1 }],
        })}
      >
        {busy ? (
          <Roll size={18} tone={look.ink} />
        ) : icon ? (
          <Icon name={icon} size={small ? 18 : 20} tone={look.ink} weight={2} />
        ) : null}
        <Txt
          variant={small ? 'small' : 'strong'}
          tone={look.ink}
          align="center"
          style={{ fontFamily: 'Cairo-700', flexShrink: 1 }}
        >
          {label}
        </Txt>
        {kbd && wide ? <Key label={kbd} tone={look.ink} /> : null}
      </Pressable>
      {disabled && reason ? (
        <Txt variant="small" tone={machine ? 'machine-muted' : 'muted'} align="center">
          {reason}
        </Txt>
      ) : null}
    </View>
  );
}

/** A key of the keyboard, small. */
export function Key({ label, tone = 'muted' }: { label: string; tone?: ColorName }) {
  const colors = useColors();
  return (
    <View
      aria-hidden
      style={{
        minWidth: 20,
        height: 20,
        paddingHorizontal: 5,
        borderRadius: 5,
        borderWidth: 1,
        borderColor: colors[tone],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt variant="tiny" tone={tone} style={{ lineHeight: 16 }}>
        {label}
      </Txt>
    </View>
  );
}

/** Only an icon: the label is for the screen reader. */
export function IconButton({
  icon,
  label,
  onPress,
  tone = 'ink',
  ground,
  size = 22,
  selected,
  disabled = false,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  /** Colour of the icon: `on-machine` on the bar, `on-counter` on the counter. */
  tone?: ColorName;
  ground?: ColorName;
  size?: number;
  selected?: boolean;
  disabled?: boolean;
}) {
  const colors = useColors();
  const [over, setOver] = useState(false);
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-pressed={selected}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onPress={onPress}
      onHoverIn={() => setOver(true)}
      onHoverOut={() => setOver(false)}
      style={({ pressed }) => ({
        width: sizes.touch,
        height: sizes.touch,
        borderRadius: radius.button,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: ground
          ? colors[ground]
          : over || pressed
            ? `${colors[tone]}1F`
            : 'transparent',
        opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
      })}
    >
      <Icon name={icon} size={size} tone={tone} />
    </Pressable>
  );
}

/** A link in or below a text: ink with a pink line under it. */
export function TextLink({
  label,
  onPress,
  href,
  tone = 'ink',
  variant = 'strong',
}: {
  label: string;
  onPress?: () => void;
  /** Alone an address outside of the app; with `onPress` a page of it: `<TextLink {...link('/about')} />`. */
  href?: string;
  tone?: ColorName;
  variant?: 'strong' | 'small' | 'body';
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row' }}>
      <Pressable role="link" {...linkTo(href, onPress)} hitSlop={12} style={{ flexShrink: 1 }}>
        <Txt variant={variant} tone={tone}>
          {label}
        </Txt>
        <View
          aria-hidden
          style={{
            height: 2,
            marginTop: -2,
            backgroundColor: tone === 'on-counter' ? colors['on-counter'] : colors['chart-1'],
          }}
        />
      </Pressable>
    </View>
  );
}

export type Choice<T extends string> = {
  value: T;
  label: string;
  count?: number;
  icon?: IconName;
};

/** Two to four choices side by side; one is always chosen. */
export function Segments<T extends string>({
  label,
  items,
  value,
  onChange,
  tone = 'ink',
}: {
  /** What is chosen here, for the screen reader. */
  label: string;
  items: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  tone?: 'ink' | 'on-counter';
}) {
  const colors = useColors();
  return (
    <View
      role="radiogroup"
      aria-label={label}
      style={{
        flexDirection: 'row',
        alignSelf: 'flex-start',
        maxWidth: '100%',
        padding: 3,
        borderRadius: radius.button,
        backgroundColor: `${colors[tone]}1C`,
      }}
    >
      {items.map((item) => {
        const chosen = item.value === value;
        return (
          <Pressable
            key={item.value}
            role="radio"
            aria-checked={chosen}
            aria-label={item.count === undefined ? item.label : `${item.label}, ${item.count}`}
            onPress={() => onChange(item.value)}
            hitSlop={{ top: 6, bottom: 6 }}
            style={{
              flexShrink: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              minHeight: 38,
              paddingHorizontal: 14,
              borderRadius: 11,
              backgroundColor: chosen ? colors.primary : 'transparent',
            }}
          >
            {item.icon ? (
              <Icon name={item.icon} size={17} tone={chosen ? 'on-primary' : tone} weight={2} />
            ) : null}
            <Txt
              variant="small"
              tone={chosen ? 'on-primary' : tone}
              lines={1}
              style={{ fontFamily: 'Cairo-700' }}
            >
              {item.label}
            </Txt>
            {item.count !== undefined ? (
              <Txt variant="print-small" tone={chosen ? 'on-primary' : tone}>
                {item.count}
              </Txt>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Filters of a list. On the phone they run out of the page at the side. */
export function FilterChips<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { wide } = useScreen();
  const { dir } = useDesign();
  const colors = useColors();
  const chips = items.map((item) => {
    const chosen = item.value === value;
    return (
      <Pressable
        key={item.value}
        role="radio"
        aria-checked={chosen}
        aria-label={item.count === undefined ? item.label : `${item.label}, ${item.count}`}
        onPress={() => onChange(item.value)}
        hitSlop={{ top: 5, bottom: 5 }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          height: sizes.small,
          paddingHorizontal: 12,
          borderRadius: 10,
          backgroundColor: chosen ? colors.primary : colors.paper,
        }}
      >
        {chosen ? <Icon name="check" size={15} tone="on-primary" weight={2.5} /> : null}
        <Txt
          variant="small"
          tone={chosen ? 'on-primary' : 'ink'}
          style={{ fontFamily: 'Cairo-600' }}
        >
          {item.label}
        </Txt>
        {item.count !== undefined ? (
          <Txt variant="print-small" tone={chosen ? 'on-primary' : 'muted'}>
            {item.count}
          </Txt>
        ) : null}
      </Pressable>
    );
  });
  if (wide)
    return (
      <View
        role="radiogroup"
        aria-label={label}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
      >
        {chips}
      </View>
    );
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // The margin of a page on the phone: the row reaches from edge to edge, and not further.
      style={{ marginHorizontal: -12, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: 12, direction: dir }}
    >
      <View role="radiogroup" aria-label={label} style={{ flexDirection: 'row', gap: 8 }}>
        {chips}
      </View>
    </ScrollView>
  );
}

/** On or off, at once. The whole line can be pressed. */
export function Toggle({
  label,
  hint,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      role="switch"
      aria-checked={value}
      aria-label={label}
      aria-disabled={disabled || undefined}
      accessibilityHint={hint}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        minHeight: sizes.control,
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <View style={{ flex: 1 }}>
        <Txt variant="strong">{label}</Txt>
        {hint ? (
          <Txt variant="small" tone="muted">
            {hint}
          </Txt>
        ) : null}
      </View>
      <View
        aria-hidden
        style={{
          width: 48,
          height: 28,
          borderRadius: 14,
          borderWidth: 2,
          borderColor: value ? colors.primary : colors.edge,
          backgroundColor: value ? colors.primary : 'transparent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: value ? 'flex-end' : 'flex-start',
          paddingHorizontal: 3,
        }}
      >
        <View
          style={{
            width: 18,
            height: 18,
            borderRadius: 9,
            backgroundColor: value ? colors['on-primary'] : colors.edge,
          }}
        />
      </View>
    </Pressable>
  );
}

/** Chosen or not, for something that happens later. `value` may be "some" for the box above a list. */
export function Check({
  label,
  value,
  onChange,
  children,
  bare = false,
  disabled = false,
}: {
  label: string;
  value: boolean | 'some';
  onChange: (value: boolean) => void;
  /** Shown instead of the label (which is still read aloud). */
  children?: ReactNode;
  /** Only the box: the label is read aloud. */
  bare?: boolean;
  disabled?: boolean;
}) {
  const colors = useColors();
  const on = value !== false;
  return (
    <Pressable
      role="checkbox"
      aria-checked={value === 'some' ? 'mixed' : value}
      aria-label={label}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onPress={() => onChange(value !== true)}
      style={{
        // The bare box is small to look at and large to hit, without pushing its neighbours away.
        ...(bare ? { padding: 11, margin: -11 } : null),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: bare ? undefined : sizes.touch,
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <View
        aria-hidden
        style={{
          width: 22,
          height: 22,
          borderRadius: 7,
          borderWidth: 2,
          borderColor: on ? colors.primary : colors.edge,
          backgroundColor: on ? colors.primary : colors.paper,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {value === true ? <Icon name="check" size={15} tone="on-primary" weight={3} /> : null}
        {value === 'some' ? (
          <View style={{ width: 10, height: 2.5, backgroundColor: colors['on-primary'] }} />
        ) : null}
      </View>
      {bare ? null : <View style={{ flex: 1 }}>{children ?? <Txt>{label}</Txt>}</View>}
    </Pressable>
  );
}
