import { View } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icons';
import { useColors, useDesign, useScreen } from './provider';
import { Txt } from './text';
import { type ColorName, radius } from './tokens';

/** The initials of a person. There are no photographs in this demo. */
export function Avatar({
  name,
  size = 40,
  on = 'paper',
  own = false,
}: {
  name: string;
  size?: number;
  /** What it lies on: on the machine it is turned around. */
  on?: 'paper' | 'counter' | 'machine';
  /** The small flamingo dot: this person belongs to the visitor's own world. */
  own?: boolean;
}) {
  const colors = useColors();
  const { language } = useDesign();
  const words = name.trim().split(/\s+/);
  const letters = `${words[0]?.[0] ?? ''}${words.length > 1 ? words[words.length - 1]![0] : ''}`;
  const machine = on === 'machine';
  return (
    <View aria-hidden style={{ width: size, height: size }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: machine ? colors.flamingo : colors.machine,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Txt
          tone={machine ? 'on-flamingo' : 'on-machine'}
          style={{
            fontFamily: 'Cairo-700',
            fontSize: size * 0.38,
            lineHeight: size * 0.56,
          }}
        >
          {language === 'ar' ? (letters[0] ?? '') : letters.toUpperCase()}
        </Txt>
      </View>
      {own ? (
        <View
          style={{
            position: 'absolute',
            top: -3,
            end: -3,
            width: 12,
            height: 12,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: colors.paper,
            backgroundColor: colors['chart-1'],
          }}
        />
      ) : null}
    </View>
  );
}

/** How many wait: at a tab, at a filter. */
export function Count({ value }: { value: number }) {
  const colors = useColors();
  return (
    <View
      aria-hidden
      style={{
        minWidth: 19,
        height: 19,
        paddingHorizontal: 5,
        borderRadius: 10,
        backgroundColor: colors.flamingo,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt tone="on-flamingo" style={{ fontFamily: 'Cairo-700', fontSize: 12, lineHeight: 18 }}>
        {value > 99 ? '99+' : value}
      </Txt>
    </View>
  );
}

export type BadgeTone = 'plain' | 'wait' | 'marker' | 'ok' | 'done' | 'bad';

const badges: Record<BadgeTone, { ground?: ColorName; ink: ColorName; border?: ColorName }> = {
  plain: { ink: 'ink', border: 'edge' },
  wait: { ground: 'sunken', ink: 'ink' },
  marker: { ground: 'marker', ink: 'on-marker' },
  ok: { ground: 'ok-soft', ink: 'ok' },
  done: { ground: 'ok', ink: 'paper' },
  bad: { ground: 'bad-soft', ink: 'bad' },
};

/** The state of a claim, a payment or a VAT line: always a word and an icon, never only a colour. */
export function Badge({
  label,
  icon,
  tone = 'plain',
}: {
  label: string;
  icon?: IconName;
  tone?: BadgeTone;
}) {
  const colors = useColors();
  const look = badges[tone];
  return (
    <View style={{ flexDirection: 'row' }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flexShrink: 1,
          gap: 5,
          minHeight: 24,
          paddingHorizontal: 8,
          borderRadius: radius.chip,
          borderWidth: 1,
          borderColor: look.border ? colors[look.border] : 'transparent',
          backgroundColor: look.ground ? colors[look.ground] : 'transparent',
        }}
      >
        {icon ? <Icon name={icon} size={14} tone={look.ink} weight={2.25} /> : null}
        <Txt
          variant="tiny"
          tone={look.ink}
          lines={1}
          style={{ fontFamily: 'Cairo-700', flexShrink: 1 }}
        >
          {label}
        </Txt>
      </View>
    </View>
  );
}

export type Step = {
  label: string;
  /** Below the name: who or when. */
  note?: string;
  state: 'done' | 'now' | 'open' | 'stopped';
};

/** The way of a claim, from the person who spent the money to the money coming back. */
export function Way({ steps, label }: { steps: readonly Step[]; label: string }) {
  const colors = useColors();
  return (
    <View role="list" aria-label={label} style={{ flexDirection: 'row' }}>
      {steps.map((step, at) => {
        const done = step.state === 'done';
        const now = step.state === 'now';
        const stopped = step.state === 'stopped';
        const before = steps[at - 1]?.state === 'done';
        return (
          <View key={at} role="listitem" style={{ flex: 1, alignItems: 'center', gap: 6 }}>
            <View
              aria-hidden
              style={{ alignSelf: 'stretch', height: 26, justifyContent: 'center' }}
            >
              {at > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    start: 0,
                    end: '50%',
                    height: 2,
                    backgroundColor: before ? colors.ink : colors.dots,
                  }}
                />
              ) : null}
              {at < steps.length - 1 ? (
                <View
                  style={{
                    position: 'absolute',
                    start: '50%',
                    end: 0,
                    height: 2,
                    backgroundColor: done ? colors.ink : colors.dots,
                  }}
                />
              ) : null}
              <View
                style={{
                  alignSelf: 'center',
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: now ? 3 : 2,
                  borderColor: done
                    ? colors.ink
                    : stopped
                      ? colors.bad
                      : now
                        ? colors['chart-1']
                        : colors.dots,
                  backgroundColor: done ? colors.ink : stopped ? colors.bad : colors.paper,
                }}
              >
                {done ? <Icon name="check" size={15} tone="paper" weight={3} /> : null}
                {stopped ? <Icon name="close" size={15} tone="paper" weight={3} /> : null}
                {now ? (
                  <View
                    style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.ink }}
                  />
                ) : null}
              </View>
            </View>
            <View style={{ alignItems: 'center', paddingHorizontal: 2 }}>
              <Txt
                variant="tiny"
                align="center"
                tone={step.state === 'open' ? 'muted' : 'ink'}
                lines={2}
                style={{ fontFamily: now ? 'Cairo-700' : 'Cairo-600' }}
              >
                {step.label}
              </Txt>
              {step.note ? (
                <Txt
                  variant="tiny"
                  tone="muted"
                  align="center"
                  lines={2}
                  style={{ fontFamily: 'Cairo-500' }}
                >
                  {step.note}
                </Txt>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export type Event = {
  id: string;
  icon: IconName;
  tone?: 'ink' | 'ok' | 'bad';
  /** A whole sentence: "Omar Haddad asked for changes". */
  text: string;
  /** "Yesterday, 14:05" */
  time: string;
  /** What somebody wrote. */
  quote?: string;
};

/** Who did what and when, newest first. */
export function History({ events, label }: { events: readonly Event[]; label: string }) {
  const colors = useColors();
  const { wide } = useScreen();
  return (
    <View role="list" aria-label={label}>
      {events.map((event, at) => (
        <View key={event.id} role="listitem" style={{ flexDirection: 'row', gap: 12 }}>
          <View aria-hidden style={{ alignItems: 'center', width: 28 }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 9,
                backgroundColor: colors.sunken,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={event.icon} size={16} tone={event.tone ?? 'ink'} weight={2} />
            </View>
            {at < events.length - 1 ? (
              <View style={{ flex: 1, width: 2, backgroundColor: colors.line, minHeight: 12 }} />
            ) : null}
          </View>
          <View style={{ flex: 1, paddingBottom: 16, gap: 1 }}>
            <View
              style={
                wide ? { flexDirection: 'row', justifyContent: 'space-between', gap: 12 } : null
              }
            >
              <Txt style={{ flexShrink: 1, paddingTop: 2 }}>{event.text}</Txt>
              <Txt variant="print-small" tone="muted" style={{ paddingTop: wide ? 3 : 0 }}>
                {event.time}
              </Txt>
            </View>
            {event.quote ? (
              <View
                style={{
                  marginTop: 6,
                  alignSelf: 'flex-start',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  borderTopStartRadius: 2,
                  backgroundColor: colors.sunken,
                }}
              >
                <Txt>{event.quote}</Txt>
              </View>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}
