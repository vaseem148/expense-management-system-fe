import { Stepper } from '@/design';
import { monthsAround } from '@/desk/budgets';
import { today } from '@/i18n/format';
import { t } from '@/i18n/texts';

export function MonthStepper({
  month,
  onChange,
}: {
  month: string;
  onChange: (month: string) => void;
}) {
  const { before, after } = monthsAround(month, today());
  return (
    <Stepper
      text={t.month(month)}
      before={before ? t.month(before) : t.act.previous}
      after={after ? t.month(after) : t.act.next}
      {...(before ? { onBefore: () => onChange(before) } : null)}
      {...(after ? { onAfter: () => onChange(after) } : null)}
    />
  );
}

/** The month of the address, or the running one when nothing sensible stands there. */
export const monthOfAddress = (asked: string | string[] | undefined): string =>
  typeof asked === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(asked) ? asked : today().slice(0, 7);
