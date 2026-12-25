import * as Haptics from 'expo-haptics';
import { Children, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Platform, Pressable, type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, Path, Pattern, Rect } from 'react-native-svg';

import { Icon } from './icon';
import type { IconName } from './icons';
import { useColors, useDesign, useReduceMotion, useScreen } from './provider';
import { Marker, Money, Txt } from './text';
import { type ColorName, time } from './tokens';

/** Patterns of an SVG need a name that is unique on the page. */
const useSvgId = (name: string) => name + useId().replace(/[^a-zA-Z0-9]/g, '');

/** The teeth of torn paper: 10 wide, 6 deep, over any width. */
export function TornEdge({ color, up = false }: { color: string; up?: boolean }) {
  const id = useSvgId('torn');
  return (
    <View
      aria-hidden
      style={[
        { height: 6, pointerEvents: 'none' },
        up ? { marginBottom: -0.5 } : { marginTop: -0.5 },
      ]}
    >
      <Svg width="100%" height={6}>
        <Defs>
          <Pattern id={id} width={10} height={6} patternUnits="userSpaceOnUse">
            <Path d={up ? 'M0 6L5 0L10 6Z' : 'M0 0H10L5 6Z'} fill={color} />
          </Pattern>
        </Defs>
        <Rect width="100%" height={6} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** The dots between a label and its amount. */
function Dots() {
  const colors = useColors();
  const id = useSvgId('dots');
  return (
    <View
      aria-hidden
      style={{
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: 12,
        minWidth: 12,
        height: 3,
        marginBottom: 6,
      }}
    >
      <Svg width="100%" height={3}>
        <Defs>
          <Pattern id={id} width={6} height={3} patternUnits="userSpaceOnUse">
            <Circle cx={3} cy={1.5} r={0.95} fill={colors.dots} />
          </Pattern>
        </Defs>
        <Rect width="100%" height={3} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** How many lines are printed already: one more every 70 ms, all of them after 900 ms, at once when nothing may move. */
function usePrinted(count: number, printing: boolean): [number, () => void] {
  const still = useReduceMotion();
  const [shown, setShown] = useState(0);
  const all = !printing || still || shown >= count;
  useEffect(() => {
    if (all) return;
    const timer = setTimeout(
      () => setShown((lines) => lines + 1),
      Math.min(time.line, time.print / count),
    );
    return () => clearTimeout(timer);
  }, [all, shown, count]);
  return [all ? count : shown, () => setShown(count)];
}

/**
 * A strip of till paper. `edge`: torn below (it has left the machine), straight (it still hangs in it), or torn at both ends.
 * With `printing` its children appear one after another; a touch shows the finished strip at once.
 */
export function Strip({
  edge = 'torn',
  printing = false,
  padded = true,
  tone = 'paper',
  children,
  style,
}: {
  edge?: 'torn' | 'straight' | 'both';
  printing?: boolean;
  /** Off for `Rows` and tables, which bring their own space. */
  padded?: boolean;
  tone?: ColorName;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const { wide } = useScreen();
  const lines = Children.toArray(children);
  const [shown, finish] = usePrinted(lines.length, printing);
  const inset = wide ? 24 : 16;
  return (
    <View
      style={style}
      {...(shown < lines.length
        ? {
            onStartShouldSetResponderCapture: () => {
              finish();
              return false;
            },
          }
        : null)}
    >
      {edge === 'both' ? <TornEdge up color={colors[tone]} /> : null}
      <View
        style={[
          // Strips side by side end on one line, however long their texts are.
          { backgroundColor: colors[tone], flexGrow: 1 },
          padded ? { paddingHorizontal: inset, paddingTop: 16, paddingBottom: 14 } : null,
        ]}
      >
        {lines.slice(0, shown)}
      </View>
      {edge === 'straight' ? null : <TornEdge color={colors[tone]} />}
    </View>
  );
}

/** Around a strip that hangs in the machine. When it leaves it in front of the eyes, it drops, tilts a little and lies still. */
export function TearOff({ hangs, children }: { hangs: boolean; children?: ReactNode }) {
  const still = useReduceMotion();
  const hung = useRef(hangs);
  const drop = useSharedValue(0);
  useEffect(() => {
    if (hung.current && !hangs && !still)
      drop.value = withSequence(
        withTiming(1, { duration: time.tear / 2, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: time.tear / 2, easing: Easing.in(Easing.quad) }),
      );
    hung.current = hangs;
  }, [hangs, still, drop]);
  const falling = useAnimatedStyle(() => ({
    transform: [{ translateY: 12 * drop.value }, { rotate: `${drop.value}deg` }],
  }));
  return <Animated.View style={falling}>{children}</Animated.View>;
}

/** The opening of the machine. A strip that hangs from it follows directly; `hangs={false}` stands below a strip that rises. */
export function Slot({ hangs = true, style }: { hangs?: boolean; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return (
    <View
      aria-hidden
      style={[
        {
          height: 12,
          borderRadius: 6,
          backgroundColor: colors.machine,
          justifyContent: 'center',
          paddingHorizontal: 8,
        },
        hangs ? { marginBottom: -6 } : { marginTop: -6 },
        style,
      ]}
    >
      <View style={{ height: 2, borderRadius: 1, backgroundColor: colors['machine-line'] }} />
    </View>
  );
}

/** The dashed line at which paper is torn apart: between two expenses of a claim, between the shop's part and ours. */
export function Perforation({ bleed = 0 }: { bleed?: number }) {
  const colors = useColors();
  return (
    <View aria-hidden style={{ height: 2, marginVertical: 12, marginHorizontal: -bleed }}>
      <Svg width="100%" height={2}>
        <Line
          x1="0"
          y1="1"
          x2="100%"
          y2="1"
          stroke={colors.edge}
          strokeWidth={1.25}
          strokeDasharray="5 5"
        />
      </Svg>
    </View>
  );
}

export type StripLineProps = {
  label: string;
  /** Text at the end: a day, a name, a number. */
  value?: string;
  /** Or money at the end, in the smallest unit. */
  amount?: number;
  /** Named only when it is not the currency of the strip (AED). */
  currency?: string;
  /** Printed (figures, codes) instead of said (names, words). */
  print?: boolean;
  /** The line that counts: larger. */
  strong?: boolean;
  /** The word that says it is uncertain ("not certain"): marker, eye, and read aloud. */
  unsure?: string;
  /** Nothing was read: this word stands there in grey ("not found"). */
  missing?: string;
  /** Makes the whole line a button. */
  onPress?: () => void;
  /** What pressing does, for the screen reader: "Change". */
  hint?: string;
  /** A small second line below. */
  note?: string;
};

/** Label, dots, value: the line of a receipt. For the screen reader it is one thing. */
export function StripLine({
  label,
  value,
  amount,
  currency,
  print = false,
  strong = false,
  unsure,
  missing,
  onPress,
  hint,
  note,
}: StripLineProps) {
  const { wide } = useScreen();
  const shown =
    amount !== undefined ? (
      <Money
        amount={amount}
        currency={currency ?? 'AED'}
        bare={currency === undefined || currency === 'AED'}
        variant={strong ? 'print-large' : 'print'}
        tone={unsure ? 'on-marker' : 'ink'}
      />
    ) : (
      <Txt
        variant={print ? 'print' : 'strong'}
        tone={missing && value === undefined ? 'muted' : unsure ? 'on-marker' : 'ink'}
        align="end"
        style={{ flexShrink: 1 }}
      >
        {value ?? missing ?? ''}
      </Txt>
    );
  const line = (
    <>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          alignContent: 'center',
          // A value that finds no room beside its label stands at the end of the next line.
          justifyContent: 'flex-end',
          columnGap: 6,
          minHeight: onPress && !wide ? 44 : 32,
        }}
      >
        <Txt variant={strong ? 'heading' : 'body'} style={{ maxWidth: '70%' }}>
          {label}
        </Txt>
        <Dots />
        {unsure ? (
          <Marker>
            {shown}
            <Icon name="eye" size={16} tone="on-marker" />
          </Marker>
        ) : (
          shown
        )}
        {onPress && !unsure ? (
          <View style={{ paddingBottom: strong ? 8 : 4 }}>
            <Icon name="forward" size={15} tone="muted" />
          </View>
        ) : null}
      </View>
      {note ? (
        <Txt variant="small" tone="muted" style={{ marginTop: -2, marginBottom: 4 }}>
          {note}
        </Txt>
      ) : null}
      {unsure ? <Hidden text={unsure} /> : null}
    </>
  );
  if (!onPress)
    return (
      <View accessible style={{ minWidth: 0 }}>
        {line}
      </View>
    );
  return (
    <Pressable
      role="button"
      onPress={onPress}
      accessibilityHint={hint}
      className="web:hover:bg-sunken active:bg-sunken"
      style={{ marginHorizontal: -8, paddingHorizontal: 8 }}
    >
      {line}
    </Pressable>
  );
}

/** Text that only the screen reader gets. */
export function Hidden({ text }: { text: string }) {
  return (
    <View style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0.01 }}>
      <Txt variant="tiny">{text}</Txt>
    </View>
  );
}

/** A decision. It lands once (`animate`), tilted, never over an amount. */
export function Stamp({
  label,
  note,
  tone = 'ok',
  animate = false,
  size = 'normal',
}: {
  label: string;
  /** Printed below the word: who or when. */
  note?: string;
  tone?: 'ok' | 'bad' | 'ink';
  animate?: boolean;
  size?: 'normal' | 'small';
}) {
  const colors = useColors();
  const { dir, language } = useDesign();
  const still = useReduceMotion();
  const landed = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (!animate) return;
    landed.value = still
      ? withTiming(1, { duration: time.fade })
      : withDelay(80, withTiming(1, { duration: time.stamp, easing: Easing.in(Easing.quad) }));
    if (Platform.OS === 'web') return;
    const buzz = setTimeout(
      () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
      still ? 0 : time.stamp + 60,
    );
    return () => clearTimeout(buzz);
  }, [animate, landed, still]);
  const tilt = dir === 'rtl' ? '8deg' : '-8deg';
  const moving = useAnimatedStyle(() => ({
    opacity: landed.value,
    transform: [{ rotate: tilt }, { scale: still ? 1 : 1.6 - 0.6 * landed.value }],
  }));
  const small = size === 'small';
  const color = colors[tone];
  const word = (small ? 15 : 24) + (language === 'ar' ? 3 : 0);
  return (
    <Animated.View
      accessible
      role="img"
      aria-label={note ? `${label}, ${note}` : label}
      style={[
        {
          alignSelf: 'flex-start',
          alignItems: 'center',
          borderWidth: small ? 2 : 3,
          borderColor: color,
          borderRadius: 6,
          padding: small ? 2 : 3,
        },
        moving,
      ]}
    >
      <View
        style={{
          borderWidth: 1,
          borderColor: color,
          borderRadius: 3,
          paddingHorizontal: small ? 8 : 14,
          paddingVertical: small ? 0 : 2,
          alignItems: 'center',
        }}
      >
        <Txt
          tone={tone}
          style={{
            fontFamily: 'Cairo-900',
            fontSize: word,
            lineHeight: Math.round(word * 1.35),
            letterSpacing: language === 'ar' ? 0 : word * 0.08,
          }}
        >
          {label}
        </Txt>
        {note ? (
          <Txt variant="print-small" tone={tone} style={{ marginTop: language === 'ar' ? 0 : -4 }}>
            {note}
          </Txt>
        ) : null}
      </View>
    </Animated.View>
  );
}

export type Severity = 'stop' | 'warn' | 'inform';

const findings: Record<Severity, { icon: IconName; ground: ColorName; ink: ColorName }> = {
  stop: { icon: 'stop', ground: 'stop', ink: 'on-stop' },
  warn: { icon: 'flag', ground: 'marker', ink: 'on-marker' },
  inform: { icon: 'info', ground: 'sunken', ink: 'ink' },
};

/** What a rule says: one bold sentence, one normal one. Stop is printed white on black, warn has the marker, inform is plain. */
export function Finding({
  severity,
  word,
  title,
  text,
  action,
  answer,
  children,
}: {
  severity: Severity;
  /** Read aloud before the title: "Stops", "To check", "Good to know". */
  word: string;
  title: string;
  text?: string;
  action?: { label: string; onPress: () => void };
  /** What the person who spent the money wrote about it. */
  answer?: string;
  /** For example the field "Say why in one sentence". */
  children?: ReactNode;
}) {
  const look = findings[severity];
  const colors = useColors();
  return (
    <View
      style={{
        backgroundColor: colors[look.ground],
        flexDirection: 'row',
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
      }}
    >
      <View style={{ paddingTop: 1 }}>
        <Icon name={look.icon} size={20} tone={look.ink} label={word} weight={2} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt tone={look.ink}>
          <Txt variant="strong" tone={look.ink} style={{ fontFamily: 'Cairo-700' }}>
            {title}
          </Txt>
          {text ? ` ${text}` : ''}
        </Txt>
        {answer ? (
          <View style={{ flexDirection: 'row', gap: 6, paddingTop: 4 }}>
            <Icon name="reply" size={16} tone={look.ink} />
            <Txt variant="small" tone={look.ink} style={{ flex: 1 }}>
              {answer}
            </Txt>
          </View>
        ) : null}
        {children ? (
          // A field in here lies on paper: its label and its line are drawn for that ground, in both themes.
          <View style={{ marginTop: 8, padding: 10, backgroundColor: colors.paper }}>
            {children}
          </View>
        ) : null}
        {action ? (
          <Pressable
            role="button"
            onPress={action.onPress}
            hitSlop={10}
            style={{ alignSelf: 'flex-start', paddingTop: 6, paddingBottom: 2 }}
          >
            <Txt variant="strong" tone={look.ink} style={{ textDecorationLine: 'underline' }}>
              {action.label}
            </Txt>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Rows on paper with a hairline between them. Give it a `Strip` with `padded={false}` around. */
export function Rows({ children }: { children?: ReactNode }) {
  const { wide } = useScreen();
  return (
    <View role="list">
      {Children.toArray(children).map((child, at) => (
        <View role="listitem" key={at}>
          {at > 0 ? (
            <View
              aria-hidden
              className="bg-line"
              style={{ height: 1, marginHorizontal: wide ? 24 : 16 }}
            />
          ) : null}
          {child}
        </View>
      ))}
    </View>
  );
}

/** The row that is open beside its list. In the browser a button cannot be "selected", but it can be the current one. */
const open: object = Platform.OS === 'web' ? { 'aria-current': 'true' } : { 'aria-selected': true };

/** One line of a list: what it is at the start, the amount or a badge at the end. */
export function Row({
  title,
  subtitle,
  leading,
  trailing,
  selected = false,
  onPress,
  onLongPress,
  hint,
  children,
}: {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  selected?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  hint?: string;
  /** Below the two lines, over the whole width: a finding, a marker. */
  children?: ReactNode;
}) {
  const { wide } = useScreen();
  const content = (
    <View
      className={selected ? 'bg-sunken' : ''}
      style={{ paddingHorizontal: wide ? 24 : 16, paddingVertical: 11, minHeight: 56, gap: 8 }}
    >
      {selected ? (
        <View
          aria-hidden
          className="bg-ink"
          style={{ position: 'absolute', top: 0, bottom: 0, start: 0, width: 4 }}
        />
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {leading}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="strong" lines={2} style={{ fontFamily: 'Cairo-700' }}>
            {title}
          </Txt>
          {subtitle ? (
            <Txt variant="small" tone="muted" lines={2}>
              {subtitle}
            </Txt>
          ) : null}
        </View>
        {trailing ? <View style={{ alignItems: 'flex-end', gap: 3 }}>{trailing}</View> : null}
      </View>
      {children}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      role="button"
      {...(selected ? open : null)}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityHint={hint}
      className="web:hover:bg-sunken active:bg-sunken"
    >
      {content}
    </Pressable>
  );
}

/** A title on the ground and a strip below it. */
export function Section({
  title,
  count,
  action,
  children,
}: {
  title: string;
  count?: number | string;
  action?: { label: string; onPress: () => void };
  children?: ReactNode;
}) {
  const { wide } = useScreen();
  return (
    <View style={{ gap: 8 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          gap: 8,
          paddingHorizontal: wide ? 0 : 8,
        }}
      >
        <Txt variant="heading" level={2} style={{ flexShrink: 1 }}>
          {title}
        </Txt>
        {count !== undefined ? <Txt variant="print">{count}</Txt> : null}
        <View style={{ flex: 1 }} />
        {action ? (
          <Pressable role="button" onPress={action.onPress} hitSlop={12}>
            <Txt variant="strong" style={{ textDecorationLine: 'underline' }}>
              {action.label}
            </Txt>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}
