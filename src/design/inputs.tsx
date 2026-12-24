import { type ReactNode, useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { addDays, formatDay, parseDay, toDate, toDay, weekdayNames, weeksOf } from './dates';
import { Field, type FieldProps } from './field';
import { Icon } from './icon';
import type { IconName } from './icons';
import { formatAmount, parseAmount } from './money';
import { Sheet } from './over';
import { IconButton } from './press';
import { useColors, useDesign } from './provider';
import { Txt } from './text';
import { radius, size } from './tokens';

type Common = Pick<
  FieldProps,
  'label' | 'hint' | 'error' | 'unsure' | 'optional' | 'editable' | 'autoFocus'
>;

/** An amount. People may type it as they like; when they leave the field it reads "1,240.00". */
export function AmountField({
  amount,
  onChange,
  currency = 'AED',
  onCurrency,
  currencyLabel,
  invalid,
  error,
  ...rest
}: Common & {
  /** In the smallest unit, null while the field is empty. */
  amount: number | null;
  onChange: (amount: number | null) => void;
  currency?: string;
  /** With it the currency is a button. */
  onCurrency?: () => void;
  /** "Change the currency" */
  currencyLabel?: string;
  /** The sentence for something that is not an amount: "Type an amount, for example 186.00." */
  invalid: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const wrong = draft !== null && draft.trim() !== '' && parseAmount(draft, currency) === null;
  const [left, setLeft] = useState(false);
  const sign = (
    <Txt variant="print" tone={rest.unsure ? 'on-marker' : 'muted'}>
      {currency}
    </Txt>
  );
  return (
    <Field
      {...rest}
      print
      inputMode="decimal"
      value={draft ?? (amount === null ? '' : formatAmount(amount, currency))}
      error={error ?? (wrong && left ? invalid : null)}
      before={
        onCurrency ? (
          <Pressable
            role="button"
            aria-label={currencyLabel}
            onPress={onCurrency}
            hitSlop={12}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
          >
            {sign}
            <Icon name="down" size={14} tone="muted" />
          </Pressable>
        ) : (
          sign
        )
      }
      onFocus={() => setLeft(false)}
      onChangeText={(text) => {
        setDraft(text);
        const next = parseAmount(text, currency);
        if (next !== null || text.trim() === '') onChange(next);
      }}
      onBlur={() => {
        setLeft(true);
        if (!wrong) setDraft(null);
      }}
    />
  );
}

/** A day: typed ("24.12.2026", "24 Dec"), picked from the month, or one press for today and yesterday. */
export function DateField({
  day,
  onChange,
  today,
  last,
  words,
  error,
  ...rest
}: Common & {
  /** "2026-12-24", null while the field is empty. */
  day: string | null;
  onChange: (day: string | null) => void;
  /** The day in Dubai. */
  today: string;
  /** No later day can be chosen; for receipts this is today. */
  last?: string;
  words: {
    today: string;
    yesterday: string;
    /** "Choose a day" */
    open: string;
    close: string;
    before: string;
    after: string;
    /** "Type a day, for example 24 Dec." */
    invalid: string;
  };
}) {
  const { language } = useDesign();
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const year = (of: string) => (of.slice(0, 4) === today.slice(0, 4) ? '' : ` ${of.slice(0, 4)}`);
  const written = day ? `${formatDay(day, language)}${year(day)}` : '';
  const parsed = draft === null ? null : parseDay(draft, today);
  const wrong = draft !== null && draft.trim() !== '' && (!parsed || (last && parsed > last));
  const pick = (next: string) => {
    onChange(next);
    setDraft(null);
    setOpen(false);
  };
  return (
    <>
      <Field
        {...rest}
        value={draft ?? written}
        error={error ?? (wrong ? words.invalid : null)}
        onChangeText={(text) => {
          setDraft(text);
          const next = parseDay(text, today);
          if (text.trim() === '') onChange(null);
          else if (next && !(last && next > last)) onChange(next);
        }}
        onBlur={() => {
          if (!wrong) setDraft(null);
        }}
        after={
          <View style={{ marginEnd: -10 }}>
            <IconButton
              icon="calendar"
              label={words.open}
              onPress={() => setOpen(true)}
              size={20}
            />
          </View>
        }
      />
      <Sheet open={open} title={rest.label} closeLabel={words.close} onClose={() => setOpen(false)}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Quick label={words.today} onPress={() => pick(today)} />
          <Quick label={words.yesterday} onPress={() => pick(addDays(today, -1))} />
        </View>
        <Month
          key={open ? 'open' : 'closed'}
          day={day}
          today={today}
          last={last}
          before={words.before}
          after={words.after}
          onPick={pick}
        />
      </Sheet>
    </>
  );
}

function Quick({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={{
        height: size.touch,
        paddingHorizontal: 16,
        borderRadius: radius.button,
        justifyContent: 'center',
        backgroundColor: colors.sunken,
      }}
    >
      <Txt variant="strong">{label}</Txt>
    </Pressable>
  );
}

function Month({
  day,
  today,
  last,
  before,
  after,
  onPick,
}: {
  day: string | null;
  today: string;
  last: string | undefined;
  before: string;
  after: string;
  onPick: (day: string) => void;
}) {
  const colors = useColors();
  const { language } = useDesign();
  const [month, setMonth] = useState((day ?? today).slice(0, 7));
  const move = (by: number) => {
    const date = toDate(`${month}-01`);
    date.setUTCMonth(date.getUTCMonth() + by);
    setMonth(toDay(date).slice(0, 7));
  };
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Txt variant="heading" style={{ flex: 1 }} aria-live="polite">
          {formatDay(`${month}-01`, language, 'month')}
        </Txt>
        <Turn back label={before} onPress={() => move(-1)} />
        <Turn
          label={after}
          onPress={() => move(1)}
          disabled={last !== undefined && month >= last.slice(0, 7)}
        />
      </View>
      <View aria-hidden style={{ flexDirection: 'row' }}>
        {weekdayNames(language).map((name) => (
          <Txt key={name} variant="tiny" tone="muted" align="center" style={{ flex: 1 }} lines={1}>
            {name}
          </Txt>
        ))}
      </View>
      {weeksOf(month).map((week, at) => (
        <View key={at} style={{ flexDirection: 'row' }}>
          {week.map((cell, column) => {
            if (!cell) return <View key={column} style={{ flex: 1, height: 44 }} />;
            const chosen = cell === day;
            const off = last !== undefined && cell > last;
            return (
              <Pressable
                key={cell}
                role="button"
                aria-label={formatDay(cell, language, 'long')}
                aria-pressed={chosen}
                aria-disabled={off || undefined}
                disabled={off}
                onPress={() => onPick(cell)}
                style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: cell === today ? 1.5 : 0,
                    borderColor: colors.edge,
                    backgroundColor: chosen ? colors.primary : 'transparent',
                    opacity: off ? 0.35 : 1,
                  }}
                >
                  <Txt variant="print" tone={chosen ? 'on-primary' : 'ink'}>
                    {Number(cell.slice(8))}
                  </Txt>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Forwards and backwards in time: the arrows turn around in Arabic with the page. */
function Turn({
  label,
  onPress,
  back = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  back?: boolean;
  disabled?: boolean;
}) {
  return (
    <View style={back ? { transform: [{ scaleX: -1 }] } : null}>
      <IconButton icon="forward" label={label} onPress={onPress} disabled={disabled} />
    </View>
  );
}

/** ‹ December 2026 ›: the month or the quarter of a page. The app writes the text. */
export function Stepper({
  text,
  before,
  after,
  onBefore,
  onAfter,
  tone = 'on-counter',
}: {
  text: string;
  /** "Month before", "Next month": read aloud. */
  before: string;
  after: string;
  /** Left out: there is nothing further in this direction. */
  onBefore?: () => void;
  onAfter?: () => void;
  tone?: 'ink' | 'on-counter';
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 2 }}>
      <View style={{ transform: [{ scaleX: -1 }], marginStart: -10 }}>
        <IconButton
          icon="forward"
          label={before}
          onPress={onBefore}
          disabled={!onBefore}
          tone={tone}
        />
      </View>
      <Txt
        variant="heading"
        tone={tone}
        aria-live="polite"
        align="center"
        style={{ minWidth: 120 }}
      >
        {text}
      </Txt>
      <IconButton icon="forward" label={after} onPress={onAfter} disabled={!onAfter} tone={tone} />
    </View>
  );
}

export type Option<T extends string> = {
  value: T;
  label: string;
  note?: string;
  icon?: IconName;
  /** An avatar or a category in the place of the icon. */
  leading?: ReactNode;
};

/** React Native does not know this role, the browser needs it around options. */
const listbox: object = { role: Platform.OS === 'web' ? 'listbox' : 'list' };

/** One of many: opens a sheet, with a search from eight entries on. */
export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder,
  words,
  hint,
  error,
  unsure,
  optional,
  editable = true,
}: Common & {
  value: T | null;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  placeholder: string;
  words: { close: string; search: string; nothing: string };
}) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const chosen = options.find((option) => option.value === value);
  const wanted = text.trim().toLowerCase();
  const found = wanted
    ? options.filter((option) =>
        `${option.label} ${option.note ?? ''}`.toLowerCase().includes(wanted),
      )
    : options;
  const below = error ?? unsure ?? hint;
  const marked = Boolean(unsure) && !error;
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <Txt variant="small" style={{ fontFamily: 'Cairo-600' }}>
          {label}
        </Txt>
        {optional ? (
          <Txt variant="small" tone="muted">
            {optional}
          </Txt>
        ) : null}
      </View>
      <Pressable
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-disabled={!editable || undefined}
        {...{ 'aria-haspopup': 'dialog' }}
        accessibilityValue={{ text: chosen?.label ?? placeholder }}
        disabled={!editable}
        onPress={() => {
          setText('');
          setOpen(true);
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          minHeight: size.control,
          paddingHorizontal: 12,
          borderRadius: radius.field,
          borderWidth: error ? 2 : 1,
          margin: error ? 0 : 1,
          borderColor: error ? colors.bad : colors.edge,
          backgroundColor: marked ? colors.marker : colors.sunken,
          opacity: editable ? 1 : 0.6,
        }}
      >
        {chosen?.icon ? (
          <Icon name={chosen.icon} size={20} tone={marked ? 'on-marker' : 'ink'} />
        ) : null}
        <Txt
          variant="strong"
          tone={marked ? 'on-marker' : chosen ? 'ink' : 'muted'}
          lines={1}
          style={{ flex: 1 }}
        >
          {chosen?.label ?? placeholder}
        </Txt>
        <Icon name="down" size={18} tone={marked ? 'on-marker' : 'muted'} />
      </Pressable>
      {below ? (
        <Txt variant="small" tone={error ? 'bad' : marked ? 'ink' : 'muted'}>
          {below}
        </Txt>
      ) : null}
      <Sheet open={open} title={label} closeLabel={words.close} onClose={() => setOpen(false)}>
        {options.length >= 8 ? (
          <SearchField label={words.search} value={text} onChange={setText} clear={words.close} />
        ) : null}
        <View {...listbox} aria-label={label}>
          {found.map((option) => {
            const here = option.value === value;
            return (
              <Pressable
                key={option.value}
                role="option"
                aria-selected={here}
                onPress={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className="web:hover:bg-sunken active:bg-sunken"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 52,
                  paddingHorizontal: 10,
                  marginHorizontal: -10,
                  borderRadius: 12,
                }}
              >
                {option.leading ?? (option.icon ? <Icon name={option.icon} size={21} /> : null)}
                <View style={{ flex: 1 }}>
                  <Txt variant="strong">{option.label}</Txt>
                  {option.note ? (
                    <Txt variant="small" tone="muted">
                      {option.note}
                    </Txt>
                  ) : null}
                </View>
                {here ? <Icon name="check" size={20} weight={2.5} /> : null}
              </Pressable>
            );
          })}
        </View>
        {found.length === 0 ? <Txt tone="muted">{words.nothing}</Txt> : null}
      </Sheet>
    </View>
  );
}

/** Search in a list. The app gives it the key `/`; Esc empties it. It answers 250 ms after the last letter. */
export function SearchField({
  label,
  value,
  onChange,
  clear,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** "Clear" */
  clear: string;
}) {
  const [draft, setDraft] = useState(value);
  const [known, setKnown] = useState(value);
  if (value !== known) {
    setKnown(value);
    setDraft(value);
  }
  useEffect(() => {
    if (draft === value) return;
    const timer = setTimeout(() => onChange(draft), 250);
    return () => clearTimeout(timer);
  }, [draft, value, onChange]);
  const empty = () => {
    setDraft('');
    onChange('');
  };
  return (
    <Field
      label={label}
      hideLabel
      placeholder={label}
      icon="search"
      value={draft}
      onChangeText={setDraft}
      inputMode="search"
      enterKeyHint="search"
      autoCapitalize="none"
      autoCorrect={false}
      onKeyPress={(event) => {
        if (event.nativeEvent.key === 'Escape') empty();
      }}
      after={
        draft ? (
          <View style={{ marginEnd: -10 }}>
            <IconButton icon="close" label={clear} onPress={empty} size={18} />
          </View>
        ) : null
      }
    />
  );
}
