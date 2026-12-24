import type { ComponentRef, ReactNode, Ref } from 'react';
import { Platform, type StyleProp, Text, type TextProps, type TextStyle, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { formatAmount, speakAmount } from './money';
import { useColors, useDesign, useScreen, webDir } from './provider';
import type { ColorName } from './tokens';

type Look = { font: string; phone: [number, number]; wide: [number, number]; tight?: number };

const looks = {
  display: { font: 'Cairo-900', phone: [36, 42], wide: [56, 62], tight: -0.02 },
  title: { font: 'Cairo-700', phone: [24, 32], wide: [28, 36], tight: -0.01 },
  heading: { font: 'Cairo-700', phone: [18, 26], wide: [18, 26] },
  strong: { font: 'Cairo-600', phone: [16, 24], wide: [15, 22] },
  body: { font: 'Cairo-400', phone: [16, 24], wide: [15, 22] },
  small: { font: 'Cairo-500', phone: [14, 20], wide: [13.5, 20] },
  tiny: { font: 'Cairo-600', phone: [12, 16], wide: [12, 16] },
  'print-total': { font: 'Azeret-700', phone: [40, 48], wide: [48, 56], tight: -0.04 },
  'print-large': { font: 'Azeret-700', phone: [24, 32], wide: [24, 32], tight: -0.03 },
  print: { font: 'Azeret-600', phone: [15, 22], wide: [14, 22] },
  'print-small': { font: 'Azeret-500', phone: [13, 20], wide: [12.5, 20] },
} as const satisfies Record<string, Look>;

export type Variant = keyof typeof looks;

/** The large figure of a strip is smaller from seven characters on and again from ten: 1,234,567.89 stands whole on a phone of 320 px. */
const longTotals = {
  phone: [
    [36, 44],
    [28, 36],
  ],
  wide: [
    [40, 48],
    [32, 40],
  ],
} as const;

export type TxtProps = Omit<TextProps, 'role' | 'ref'> & {
  variant?: Variant;
  tone?: ColorName;
  align?: 'start' | 'center' | 'end';
  /** At most so many lines, then "…". */
  lines?: number;
  /** Makes it a heading: 1 for the title of the page, 2 for a section, 3 inside of it. */
  level?: 1 | 2 | 3;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof Text>>;
};

const letters = (children: ReactNode): string =>
  Array.isArray(children) ? children.map(letters).join('') : String(children ?? '');

/**
 * All text of the app. The variant decides family, size and line; nothing else sets a font. Printed text runs from left to right in
 * both languages, unless there are Arabic words in it: they are set in Cairo, because the print type has no Arabic letters.
 */
export function Txt({
  variant = 'body',
  tone = 'ink',
  align = 'start',
  lines,
  level,
  style,
  children,
  ...rest
}: TxtProps) {
  const colors = useColors();
  const { dir, language } = useDesign();
  const { wide } = useScreen();
  const look: Look = looks[variant];
  const [fontSize, line] = wide ? look.wide : look.phone;
  const print = look.font.startsWith('Azeret');
  const words = !print || /[\u0600-\u06FF]/.test(letters(children));
  const arabic = language === 'ar' && words;
  // The browser takes left and right literally, a phone turns them around by itself.
  const turned = dir === 'rtl' && Platform.OS === 'web';
  const start = turned ? 'right' : 'left';
  const end = turned ? 'left' : 'right';
  const base: TextStyle = {
    fontFamily:
      !print || !words ? look.font : variant === 'print-small' ? 'Cairo-500' : 'Cairo-700',
    fontSize,
    lineHeight: arabic ? Math.round(line * 1.1) : line,
    letterSpacing: arabic || !look.tight ? 0 : look.tight * fontSize,
    color: colors[tone],
    writingDirection: words ? dir : 'ltr',
    ...(align === 'center'
      ? { textAlign: 'center' }
      : align === 'end'
        ? { textAlign: end }
        : words
          ? null
          : { textAlign: start }),
  };
  return (
    <Text
      {...rest}
      {...(level ? { role: 'heading' as const, 'aria-level': level } : null)}
      {...(lines ? { numberOfLines: lines } : null)}
      style={[base, style]}
    >
      {children}
    </Text>
  );
}

/** Codes, card numbers, amounts: they run from left to right in every language, and stand where the line of the page begins. */
export function Ltr({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const { dir } = useDesign();
  return (
    <View
      {...webDir('ltr')}
      style={[
        {
          direction: 'ltr',
          flexDirection: 'row',
          justifyContent: dir === 'rtl' ? 'flex-end' : 'flex-start',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/**
 * The sign of the UAE dirham (U+20C3), drawn after the guideline of the Central Bank of the UAE: left of the figure, as high as
 * its digits, black or white. Fonts do not have it yet.
 */
export function DirhamSign({ height, color }: { height: number; color: string }) {
  return (
    <Svg width={height * 1.15} height={height} viewBox="0 0 1150 1000" aria-hidden>
      <Path d={sign} fill={color} />
    </Svg>
  );
}

const sign =
  'M825 500C825 517 824 534 824 550L300 550L300 450L824 450C824 466 825 483 825 500M454 950L300 950L300 650L813 650C780 839 673 945 454 950M300 50L453 50C659 50 778 141 813 350L300 350ZM1141 470L1150 478L1150 453C1150 396 1110 350 1061 350L983 350C929 122 743 0 466 0C289 0 267 0 100 0C100 0 150 42 150 175L150 350L58 350C40 350 23 343 9 330L0 322L0 347C0 404 40 450 89 450L150 450L150 550L58 550C40 550 23 543 9 530L0 522L0 547C0 604 40 650 89 650L150 650L150 833C150 962 100 1000 100 1000L466 1000C751 1000 931 877 984 650L1092 650C1110 650 1127 657 1141 670L1150 678L1150 653C1150 596 1110 550 1061 550L998 550C999 534 1000 517 1000 500C1000 483 999 466 998 450L1092 450C1110 450 1127 457 1141 470';

export type MoneyProps = {
  /** A whole number of the smallest unit: 124000 is 1,240.00. */
  amount: number;
  currency?: string;
  variant?: 'print-total' | 'print-large' | 'print' | 'print-small';
  tone?: ColorName;
  /** Only the figure: in columns and on strips whose head already names the currency. */
  bare?: boolean;
  /** What the screen reader says instead of the amount in words. */
  spoken?: string;
};

/** An amount is never cut: a browser keeps it on one line, a phone makes it smaller where it finds no room. */
const whole =
  Platform.OS === 'web'
    ? { style: { whiteSpace: 'nowrap' } as TextStyle }
    : { style: null, lines: 1, adjustsFontSizeToFit: true };

export function Money({
  amount,
  currency = 'AED',
  variant = 'print',
  tone = 'ink',
  bare = false,
  spoken,
}: MoneyProps) {
  const colors = useColors();
  const { language } = useDesign();
  const { wide } = useScreen();
  const look: Look = looks[variant];
  const screen = wide ? 'wide' : 'phone';
  const figure = formatAmount(amount, currency);
  const [fontSize, lineHeight] =
    variant === 'print-total' && figure.length > 6
      ? longTotals[screen][figure.length > 9 ? 1 : 0]
      : look[screen];
  const size = { fontSize, lineHeight, letterSpacing: (look.tight ?? 0) * fontSize };
  const digits = fontSize * 0.7;
  return (
    <View
      {...webDir('ltr')}
      accessible
      role="img"
      aria-label={spoken ?? speakAmount(amount, currency, language)}
      style={{ direction: 'ltr', flexDirection: 'row', alignItems: 'baseline' }}
    >
      {bare ? null : currency === 'AED' ? (
        <View style={{ marginEnd: Math.max(4, fontSize * 0.24) }}>
          <DirhamSign height={digits} color={colors[tone]} />
        </View>
      ) : (
        <Txt variant={variant} tone={tone} style={[size, { marginEnd: fontSize * 0.4 }]}>
          {currency}
        </Txt>
      )}
      <Txt variant={variant} tone={tone} {...whole} style={[size, whole.style]}>
        {figure}
      </Txt>
    </View>
  );
}

/** The yellow marker behind something that a person should look at. */
export function Marker({ children }: { children: ReactNode }) {
  return (
    <View
      className="flex-row items-center gap-1.5 self-start bg-marker px-1.5"
      style={{ borderRadius: 3 }}
    >
      {children}
    </View>
  );
}
