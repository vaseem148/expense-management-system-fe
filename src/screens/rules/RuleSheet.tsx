import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { useReference } from '@/api/reference';
import {
  AmountField,
  Button,
  Check,
  Field,
  NoticeBar,
  Sheet,
  Toggle,
  Txt,
  useToast,
} from '@/design';
import { t } from '@/i18n/texts';

import { Example } from './Example';
import { type Rule, type RuleSettings, useRule } from './useRule';

/** Smallest and largest value of the numbers, as the contract has them. */
const bounds = {
  days: { least: 1, most: 366 },
  minCount: { least: 5, most: 100 },
  strictness: { least: 2, most: 10 },
} as const;
type NumberKey = keyof typeof bounds;

/** One dirham: a limit below it would stop everything. */
export const leastLimit = 100;

/** Digits of both scripts, with a comma or a point for decimals. Null when it is no number. */
export function numberOf(text: string): number | null {
  const plain = text
    .trim()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[,٫]/, '.');
  return /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : null;
}

/** The values of one rule in fields. Below them stands what people will read. */
export function RuleSheet({ rule, onClose }: { rule: Rule; onClose: () => void }) {
  const toast = useToast();
  const { change, busy, problem } = useRule(rule);
  const { categories } = useReference();
  const { settings } = rule;
  const [above, setAbove] = useState(settings.above?.amount ?? null);
  const [weekend, setWeekend] = useState(settings.weekend ?? false);
  const [holidays, setHolidays] = useState(settings.holidays ?? false);
  const [chosen, setChosen] = useState<readonly string[]>(settings.categoryIds ?? []);
  const [numbers, setNumbers] = useState<Record<NumberKey, string>>({
    days: String(settings.days ?? ''),
    minCount: String(settings.minCount ?? ''),
    strictness: String((settings.strictness ?? 0) / 10),
  });
  const [tried, setTried] = useState(false);

  const wrong = (key: NumberKey): string | null => {
    if (settings[key] === undefined) return null;
    const { least, most } = bounds[key];
    const value = numberOf(numbers[key]);
    if (value === null || (key !== 'strictness' && !Number.isInteger(value)))
      return t.fieldProblem({ code: 'wrong_type' });
    if (value < least) return t.fieldProblem({ code: 'too_small', limit: least });
    return value > most ? t.fieldProblem({ code: 'too_large', limit: most }) : null;
  };
  const wrongSum =
    settings.above === undefined
      ? null
      : above === null
        ? t.field.notAnAmount
        : above < leastLimit
          ? t.rules.tooSmall
          : null;
  const fine = !wrongSum && !wrong('days') && !wrong('minCount') && !wrong('strictness');

  // Only the settings that belong to this rule: the server refuses all others.
  const typed: RuleSettings = {
    ...(settings.above && above ? { above: { amount: above, currency: 'AED' } } : null),
    ...(settings.categoryIds
      ? { categoryIds: categories.map(({ id }) => id).filter((id) => chosen.includes(id)) }
      : null),
    ...(settings.weekend === undefined ? null : { weekend }),
    ...(settings.holidays === undefined ? null : { holidays }),
    ...(settings.days === undefined ? null : { days: numberOf(numbers.days) ?? 0 }),
    ...(settings.minCount === undefined ? null : { minCount: numberOf(numbers.minCount) ?? 0 }),
    ...(settings.strictness === undefined
      ? null
      : { strictness: Math.round((numberOf(numbers.strictness) ?? 0) * 10) }),
  };

  const save = async () => {
    setTried(true);
    if (!fine || !(await change({ settings: typed }))) return;
    toast({ text: t.rules.saved });
    onClose();
  };

  const number = (key: NumberKey, hint?: string): ReactNode =>
    settings[key] === undefined ? null : (
      <Field
        label={t.rules.fields[key]}
        value={numbers[key]}
        onChangeText={(text) => setNumbers({ ...numbers, [key]: text })}
        inputMode={key === 'strictness' ? 'decimal' : 'numeric'}
        print
        {...(hint ? { hint } : null)}
        error={tried ? wrong(key) : null}
      />
    );

  return (
    <Sheet
      open
      title={t.ruleName[rule.code]}
      onClose={onClose}
      closeLabel={t.act.close}
      foot={<Button label={t.act.save} busy={busy} grow onPress={() => void save()} />}
    >
      <View style={{ gap: 20 }}>
        {problem ? <NoticeBar kind="marker" text={t.problem(problem)} /> : null}
        {settings.above === undefined ? null : (
          <AmountField
            label={t.rules.fields.above}
            amount={above}
            onChange={setAbove}
            invalid={t.field.notAnAmount}
            error={tried ? wrongSum : null}
          />
        )}
        {number('days')}
        {number('strictness', t.rules.fields.strictnessHint)}
        {number('minCount')}
        {settings.weekend === undefined ? null : (
          <Toggle label={t.rules.fields.weekend} value={weekend} onChange={setWeekend} />
        )}
        {settings.holidays === undefined ? null : (
          <Toggle label={t.rules.fields.holidays} value={holidays} onChange={setHolidays} />
        )}
        {settings.categoryIds === undefined ? null : (
          <View role="group" aria-label={t.rules.fields.categories}>
            <Txt variant="strong">{t.rules.fields.categories}</Txt>
            {categories.map(({ id, name }) => (
              <Check
                key={id}
                label={t.pick(name)}
                value={chosen.includes(id)}
                onChange={(on) =>
                  setChosen(on ? [...chosen, id] : chosen.filter((other) => other !== id))
                }
              />
            ))}
          </View>
        )}
        {fine ? <Example rule={{ ...rule, settings: typed }} /> : null}
        <Txt variant="small" tone="muted">
          {t.rules.appliesNow}
        </Txt>
      </View>
    </Sheet>
  );
}
