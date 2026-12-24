import { type ReactNode, useState } from 'react';
import { type LayoutChangeEvent, Pressable, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';

import { formatAmount } from './money';
import { TextLink } from './press';
import { useColors, useDesign, useScreen, webDir } from './provider';
import { Txt } from './text';
import type { ColorName } from './tokens';

/** 214300.00 -> "214K": only for axes. */
function short(amount: number): string {
  const whole = amount / 100;
  if (Math.abs(whole) >= 1_000_000) return `${+(whole / 1_000_000).toFixed(1)}M`;
  if (Math.abs(whole) >= 10_000) return `${+(whole / 1000).toFixed(0)}K`;
  if (Math.abs(whole) >= 1000) return `${+(whole / 1000).toFixed(1)}K`;
  return String(Math.round(whole));
}

/** A round step so that two to four lines cover the chart. */
function steps(top: number): number[] {
  if (top <= 0) return [0];
  const raw = top / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((times) => times * power).find((size) => size >= raw)!;
  const lines: number[] = [];
  for (let at = 0; at < top + step * 0.02; at += step) lines.push(Math.round(at));
  return lines;
}

function useWidth(): [number, (event: LayoutChangeEvent) => void] {
  const [width, setWidth] = useState(0);
  return [width, (event) => setWidth(Math.round(event.nativeEvent.layout.width))];
}

export type ChartTable = { head: readonly string[]; rows: readonly (readonly string[])[] };

/** Every chart: a sentence as its title, a legend, and the same numbers as a table. */
export function Chart({
  title,
  legend = [],
  table,
  words,
  children,
}: {
  /** What the chart says: "Strategy will end AED 1,900 over". */
  title: string;
  legend?: readonly { label: string; tone: ColorName; line?: boolean }[];
  table: ChartTable;
  /** "Show as table", "Show as chart" */
  words: { table: string; chart: string };
  children: ReactNode;
}) {
  const colors = useColors();
  const [asTable, setAsTable] = useState(false);
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
        <Txt variant="strong" level={3} style={{ flex: 1, fontFamily: 'Cairo-700' }}>
          {title}
        </Txt>
        <TextLink
          label={asTable ? words.chart : words.table}
          variant="small"
          onPress={() => setAsTable(!asTable)}
        />
      </View>
      {asTable ? (
        <View role="table" aria-label={title}>
          {[table.head, ...table.rows].map((row, line) => (
            <View
              key={line}
              role="row"
              style={{
                flexDirection: 'row',
                gap: 12,
                paddingVertical: 6,
                borderTopWidth: line ? 1 : 0,
                borderTopColor: colors.line,
              }}
            >
              {row.map((cell, at) => (
                <View key={at} role={line ? 'cell' : 'columnheader'} style={{ flex: at ? 1 : 1.4 }}>
                  <Txt
                    variant={line && at ? 'print-small' : 'small'}
                    tone={line ? 'ink' : 'muted'}
                    align={at ? 'end' : 'start'}
                  >
                    {cell}
                  </Txt>
                </View>
              ))}
            </View>
          ))}
        </View>
      ) : (
        <>
          {legend.length > 1 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 }}>
              {legend.map((entry) => (
                <View
                  key={entry.label}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                >
                  <View
                    aria-hidden
                    style={
                      entry.line
                        ? {
                            width: 14,
                            borderTopWidth: 2,
                            borderStyle: 'dashed',
                            borderColor: colors[entry.tone],
                          }
                        : {
                            width: 12,
                            height: 12,
                            borderRadius: 3,
                            backgroundColor: colors[entry.tone],
                          }
                    }
                  />
                  <Txt variant="small" tone="muted">
                    {entry.label}
                  </Txt>
                </View>
              ))}
            </View>
          ) : null}
          {children}
        </>
      )}
    </View>
  );
}

/**
 * A budget as a strip: spent is printed, submitted is pink, what is left is blank paper. The limit is the end of the strip; above it
 * the strip runs on, and what was spent there is red. The bracket is where the month will probably end.
 */
export function Meter({
  label,
  budget,
  spent,
  submitted = 0,
  added = 0,
  forecast,
  slim = false,
}: {
  /** The whole thing in words, read aloud: "Strategy: 47,600 of 60,000 dirhams spent ...". */
  label: string;
  budget: number;
  spent: number;
  submitted?: number;
  /** One claim that is being decided about: its own part with an outline. */
  added?: number;
  forecast?: { low: number; high: number };
  slim?: boolean;
}) {
  const colors = useColors();
  const top = Math.max(budget, spent + submitted + added, forecast?.high ?? 0, 1);
  const part = (amount: number) => `${(Math.max(0, amount) / top) * 100}%` as const;
  const height = slim ? 10 : 18;
  const beyond = top > budget;
  const above = Math.max(0, spent - budget);
  const broken = spent + submitted + added > budget;
  return (
    <View accessible role="img" aria-label={label} style={{ paddingBottom: forecast ? 9 : 0 }}>
      <View
        style={{
          height,
          flexDirection: 'row',
          backgroundColor: colors.sunken,
          borderRadius: 3,
          gap: 2,
          overflow: 'hidden',
        }}
      >
        <View style={{ width: part(spent - above), backgroundColor: colors.ink }} />
        {above > 0 ? <View style={{ width: part(above), backgroundColor: colors.bad }} /> : null}
        {submitted > 0 ? (
          <View style={{ width: part(submitted), backgroundColor: colors['chart-1'] }} />
        ) : null}
        {added > 0 ? (
          <View
            style={{
              width: part(added),
              backgroundColor: colors['chart-wash'],
              borderWidth: 2,
              borderColor: colors['chart-1'],
            }}
          />
        ) : null}
      </View>
      {beyond ? (
        <View
          style={{
            position: 'absolute',
            top: -5,
            height: height + 10,
            start: part(budget),
            marginStart: -3,
            width: 6,
            borderWidth: 2,
            borderTopWidth: 0,
            borderBottomWidth: 0,
            borderColor: colors.paper,
            backgroundColor: broken ? colors.bad : colors.muted,
          }}
        />
      ) : (
        <View
          style={{
            position: 'absolute',
            top: -2,
            height: height + 4,
            end: 0,
            width: 2,
            backgroundColor: colors.edge,
          }}
        />
      )}
      {forecast ? (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            start: part(forecast.low),
            width: part(forecast.high - forecast.low),
            minWidth: 6,
            height: 6,
            borderWidth: 1.5,
            borderTopWidth: 0,
            borderColor: colors.edge,
          }}
        />
      ) : null}
    </View>
  );
}

export type Column = {
  /** Below the column: "Dec". */
  name: string;
  /** Read aloud and shown above when pressed: "December 2026". */
  full: string;
  value: number;
  /** The running month. */
  now?: boolean;
};

/** A value for every month. The limit is a dashed line that ends in its name. Pressing a column shows its number. */
export function Columns({
  columns,
  limit,
  height = 170,
  currency = 'AED',
}: {
  columns: readonly Column[];
  limit?: { value: number; label: string };
  height?: number;
  currency?: string;
}) {
  const colors = useColors();
  const { dir } = useDesign();
  const [width, measure] = useWidth();
  const last = columns.length - 1;
  const [chosen, setChosen] = useState<number | null>(null);
  const top = Math.max(...columns.map((column) => column.value), limit?.value ?? 0, 1) * 1.04;
  const lines = steps(top);
  const axis = 40;
  const plot = height - 24;
  const y = (value: number) => plot - (value / top) * (plot - 22);
  const slot = width > axis ? (width - axis) / columns.length : 0;
  const bar = Math.min(24, slot * 0.62);
  const at = chosen ?? last;
  const shown = columns[at];
  /** Names that would touch each other are left out, counted from the last column on. */
  const widest = Math.max(...columns.map((column) => column.name.length)) * 7 + 4;
  const every = slot > 0 ? Math.max(1, Math.ceil(widest / slot)) : 1;
  /** The name of the limit stands at that end where the columns stay below it. */
  const highest = (some: readonly Column[]) => Math.max(...some.map((column) => column.value));
  const some = Math.ceil(columns.length / 3);
  const quietEnd = highest(columns.slice(-some)) <= highest(columns.slice(0, some));
  return (
    <View {...webDir('ltr')} style={{ direction: 'ltr' }}>
      <View onLayout={measure} style={{ height }}>
        {width > 0 ? (
          <>
            <Svg aria-hidden width={width} height={height} style={{ position: 'absolute' }}>
              {lines.map((line) => (
                <Line
                  key={line}
                  x1={axis}
                  x2={width}
                  y1={y(line)}
                  y2={y(line)}
                  stroke={colors.line}
                  strokeWidth={1}
                />
              ))}
              {columns.map((column, index) => {
                const x = axis + slot * index + (slot - bar) / 2;
                const from = y(column.value);
                const round = Math.min(4, (plot - from) / 2);
                const quiet = chosen !== null && chosen !== index;
                return (
                  <Path
                    key={column.full}
                    d={`M${x} ${plot}V${from + round}Q${x} ${from} ${x + round} ${from}H${x + bar - round}Q${x + bar} ${from} ${x + bar} ${from + round}V${plot}Z`}
                    fill={column.now ? colors['chart-1'] : colors.ink}
                    opacity={quiet ? 0.45 : 1}
                  />
                );
              })}
              {limit ? (
                <Line
                  x1={axis}
                  x2={width}
                  y1={y(limit.value)}
                  y2={y(limit.value)}
                  stroke={colors.muted}
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                />
              ) : null}
            </Svg>
            {lines.map((line) => (
              <View
                key={line}
                aria-hidden
                style={{ position: 'absolute', top: y(line) - 8, left: 0, width: axis - 8 }}
              >
                <Txt
                  variant="tiny"
                  tone="muted"
                  style={{ textAlign: 'right', fontFamily: 'Azeret-500' }}
                >
                  {short(line)}
                </Txt>
              </View>
            ))}
            {limit ? (
              <View
                aria-hidden
                style={{
                  position: 'absolute',
                  ...(quietEnd ? { right: 0 } : { left: axis }),
                  top: y(limit.value) - 19,
                }}
              >
                <Txt variant="tiny" tone="muted">
                  {limit.label}
                </Txt>
              </View>
            ) : null}
            <View
              role="list"
              style={{
                position: 'absolute',
                left: axis,
                right: 0,
                top: 0,
                bottom: 0,
                flexDirection: 'row',
              }}
            >
              {columns.map((column, index) => (
                <View key={column.full} role="listitem" style={{ flex: 1 }}>
                  <Pressable
                    aria-label={`${column.full}: ${formatAmount(column.value, currency)} ${currency}`}
                    role="button"
                    onPress={() => setChosen(chosen === index ? null : index)}
                    onHoverIn={() => setChosen(index)}
                    onHoverOut={() => setChosen(null)}
                    onFocus={() => setChosen(index)}
                    onBlur={() => setChosen(null)}
                    style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}
                  >
                    <View style={{ width: slot * every, height: 18, alignItems: 'center' }}>
                      <Txt
                        variant="tiny"
                        tone={index === at ? 'ink' : 'muted'}
                        lines={1}
                        style={{ lineHeight: 18 }}
                      >
                        {(last - index) % every ? '' : column.name}
                      </Txt>
                    </View>
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </View>
      {shown ? (
        <View
          {...webDir(dir)}
          aria-hidden
          style={{ direction: dir, flexDirection: 'row', gap: 8, paddingTop: 4 }}
        >
          <Txt variant="small" tone="muted">
            {shown.full}
          </Txt>
          <Txt variant="print-small">{formatAmount(shown.value, currency)}</Txt>
        </View>
      ) : null}
    </View>
  );
}

export type BurnDay = {
  /** "24 Dec" */
  name: string;
  /** Spent up to and including this day; left out for days that are still to come. */
  spent?: number;
  /** Expected up to this day, with its range. */
  low?: number;
  high?: number;
  expected?: number;
};

/** The month day by day: what is spent as a line, what will probably come as a band, the budget as a dashed line. */
export function Burn({
  label,
  days,
  budget,
  height = 220,
  currency = 'AED',
}: {
  /** The chart in one sentence, read aloud. */
  label: string;
  days: readonly BurnDay[];
  budget?: { value: number; label: string };
  height?: number;
  currency?: string;
}) {
  const colors = useColors();
  const { dir } = useDesign();
  const [width, measure] = useWidth();
  const [chosen, setChosen] = useState<number | null>(null);
  const axis = 40;
  const plot = height - 24;
  const top =
    Math.max(budget?.value ?? 0, ...days.map((day) => Math.max(day.spent ?? 0, day.high ?? 0)), 1) *
    1.05;
  const x = (index: number) => axis + ((width - axis - 8) * index) / Math.max(1, days.length - 1);
  const y = (value: number) => plot - (value / top) * (plot - 20);
  const known = days
    .map((day, index) => ({ day, index }))
    .filter(({ day }) => day.spent !== undefined);
  const ahead = days
    .map((day, index) => ({ day, index }))
    .filter(({ day }) => day.high !== undefined);
  const now = known[known.length - 1];
  const path = (points: [number, number][]) =>
    points
      .map(([px, py], index) => `${index ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`)
      .join('');
  const band = ahead.length
    ? `${path([
        ...(now ? [[x(now.index), y(now.day.spent!)] as [number, number]] : []),
        ...ahead.map(({ day, index }): [number, number] => [x(index), y(day.high!)]),
        ...[...ahead].reverse().map(({ day, index }): [number, number] => [x(index), y(day.low!)]),
      ])}Z`
    : '';
  /** The first and the last day, between them every fifth or tenth, never closer than a name is wide. */
  const gap = (width - axis - 8) / Math.max(1, days.length - 1);
  const every = gap * 5 >= 62 ? 5 : 10;
  const named = days
    .map((_, index) => index)
    .filter(
      (index) =>
        index === 0 ||
        index === days.length - 1 ||
        ((index + 1) % every === 0 && index * gap >= 62 && (days.length - 1 - index) * gap >= 66),
    );
  const at = chosen ?? now?.index ?? 0;
  const shown = days[at];
  const value = shown?.spent ?? shown?.expected;
  const pick = (px: number) =>
    setChosen(
      Math.max(
        0,
        Math.min(
          days.length - 1,
          Math.round(((px - axis) / (width - axis - 8)) * (days.length - 1)),
        ),
      ),
    );
  return (
    <View {...webDir('ltr')} style={{ direction: 'ltr' }}>
      <View
        accessible
        role="img"
        aria-label={label}
        onLayout={measure}
        style={{ height }}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(event) => pick(event.nativeEvent.locationX)}
        onResponderMove={(event) => pick(event.nativeEvent.locationX)}
        onPointerMove={(event) => pick(event.nativeEvent.offsetX)}
        onPointerLeave={() => setChosen(null)}
      >
        {width > 0 ? (
          <View style={{ pointerEvents: 'none', flex: 1 }}>
            <Svg width={width} height={height} style={{ position: 'absolute' }}>
              {steps(top).map((line) => (
                <Line
                  key={line}
                  x1={axis}
                  x2={width}
                  y1={y(line)}
                  y2={y(line)}
                  stroke={colors.line}
                  strokeWidth={1}
                />
              ))}
              {band ? <Path d={band} fill={colors['chart-wash']} /> : null}
              {ahead.length ? (
                <Path
                  d={path([
                    ...(now ? [[x(now.index), y(now.day.spent!)] as [number, number]] : []),
                    ...ahead
                      .filter(({ day }) => day.expected !== undefined)
                      .map(({ day, index }): [number, number] => [x(index), y(day.expected!)]),
                  ])}
                  fill="none"
                  stroke={colors['chart-1']}
                  strokeWidth={2}
                  strokeDasharray="2 5"
                  strokeLinecap="round"
                />
              ) : null}
              {budget ? (
                <Line
                  x1={axis}
                  x2={width}
                  y1={y(budget.value)}
                  y2={y(budget.value)}
                  stroke={colors.muted}
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                />
              ) : null}
              <Path
                d={path(known.map(({ day, index }) => [x(index), y(day.spent!)]))}
                fill="none"
                stroke={colors.ink}
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {chosen !== null ? (
                <Line x1={x(at)} x2={x(at)} y1={4} y2={plot} stroke={colors.edge} strokeWidth={1} />
              ) : null}
              {value !== undefined ? (
                <Rect
                  x={x(at) - 5}
                  y={y(value) - 5}
                  width={10}
                  height={10}
                  rx={5}
                  fill={shown?.spent !== undefined ? colors.ink : colors['chart-1']}
                  stroke={colors.paper}
                  strokeWidth={2}
                />
              ) : null}
            </Svg>
            {steps(top).map((line) => (
              <View
                key={line}
                aria-hidden
                style={{ position: 'absolute', top: y(line) - 8, left: 0, width: axis - 8 }}
              >
                <Txt
                  variant="tiny"
                  tone="muted"
                  style={{ textAlign: 'right', fontFamily: 'Azeret-500' }}
                >
                  {short(line)}
                </Txt>
              </View>
            ))}
            {budget ? (
              <View
                aria-hidden
                style={{ position: 'absolute', left: axis + 4, top: y(budget.value) - 19 }}
              >
                <Txt variant="tiny" tone="muted">
                  {budget.label}
                </Txt>
              </View>
            ) : null}
            {named.map((index) => {
              const first = index === 0;
              const end = index === days.length - 1;
              return (
                <View
                  key={index}
                  aria-hidden
                  style={{
                    position: 'absolute',
                    top: plot + 6,
                    width: 80,
                    ...(end ? { right: 0 } : { left: first ? axis : x(index) - 40 }),
                  }}
                >
                  <Txt
                    variant="tiny"
                    tone="muted"
                    style={{ textAlign: first ? 'left' : end ? 'right' : 'center' }}
                    lines={1}
                  >
                    {days[index]!.name}
                  </Txt>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
      {shown && value !== undefined ? (
        <View
          {...webDir(dir)}
          aria-hidden
          style={{ direction: dir, flexDirection: 'row', gap: 8, paddingTop: 4 }}
        >
          <Txt variant="small" tone="muted">
            {shown.name}
          </Txt>
          <Txt variant="print-small">
            {shown.spent === undefined && shown.low !== undefined && shown.high !== undefined
              ? `${formatAmount(shown.low, currency)} – ${formatAmount(shown.high, currency)}`
              : formatAmount(value, currency)}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

/** Sums by name, longest first. The number stands at the end of its bar. */
export function Bars({
  bars,
  currency = 'AED',
  onPress,
}: {
  bars: readonly { key: string; label: string; value: number; now?: boolean }[];
  currency?: string;
  onPress?: (key: string) => void;
}) {
  const colors = useColors();
  const top = Math.max(...bars.map((bar) => bar.value), 1);
  // Filled up to the longest one with spaces of the same width: so the points are below each other in Arabic too.
  const written = bars.map((bar) => formatAmount(bar.value, currency));
  const longest = Math.max(...written.map((amount) => amount.length));
  return (
    <View role="list" style={{ gap: 10 }}>
      {bars.map((bar, at) => {
        const line = (
          <View style={{ gap: 3 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Txt variant="small" style={{ flexShrink: 1 }} lines={1}>
                {bar.label}
              </Txt>
              <Txt variant="print-small">{written[at]!.padStart(longest, '\u00A0')}</Txt>
            </View>
            <View aria-hidden style={{ height: 10, flexDirection: 'row' }}>
              {/* Nothing is drawn for nothing: a sliver would look like a small sum. */}
              {bar.value > 0 ? (
                <View
                  style={{
                    width: `${(bar.value / top) * 100}%`,
                    minWidth: 3,
                    borderTopEndRadius: 4,
                    borderBottomEndRadius: 4,
                    backgroundColor: bar.now ? colors['chart-1'] : colors.ink,
                  }}
                />
              ) : null}
            </View>
          </View>
        );
        return (
          <View key={bar.key} role="listitem">
            {onPress ? (
              <Pressable
                role="button"
                aria-label={`${bar.label}, ${formatAmount(bar.value, currency)} ${currency}`}
                onPress={() => onPress(bar.key)}
                className="web:hover:bg-sunken active:bg-sunken"
              >
                {line}
              </Pressable>
            ) : (
              line
            )}
          </View>
        );
      })}
    </View>
  );
}

/** The parts of one sum side by side, each with its name, its amount and what it consists of below. */
export function Split({
  label,
  parts,
  currency = 'AED',
}: {
  label: string;
  parts: readonly { key: string; label: string; note?: string; value: number; tone: ColorName }[];
  currency?: string;
}) {
  const colors = useColors();
  const { wide } = useScreen();
  const sum = parts.reduce((all, part) => all + part.value, 0) || 1;
  return (
    <View style={{ gap: 12 }}>
      <View
        accessible
        role="img"
        aria-label={label}
        style={{ height: 22, flexDirection: 'row', gap: 2, borderRadius: 4, overflow: 'hidden' }}
      >
        {parts
          .filter((part) => part.value > 0)
          .map((part) => (
            <View
              key={part.key}
              style={{
                flexGrow: part.value / sum,
                flexBasis: 0,
                minWidth: 4,
                backgroundColor: colors[part.tone],
              }}
            />
          ))}
      </View>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 24 : 10 }}>
        {parts.map((part) => (
          <View key={part.key} style={{ flex: wide ? 1 : undefined, flexDirection: 'row', gap: 8 }}>
            <View
              aria-hidden
              style={{
                width: 12,
                height: 12,
                marginTop: 5,
                borderRadius: 3,
                backgroundColor: colors[part.tone],
              }}
            />
            <View style={{ flex: 1 }}>
              <Txt variant="small">{part.label}</Txt>
              <Txt variant="print">{formatAmount(part.value, currency)}</Txt>
              {part.note ? (
                <Txt variant="small" tone="muted">
                  {part.note}
                </Txt>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
