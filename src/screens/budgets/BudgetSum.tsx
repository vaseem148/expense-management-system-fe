import { View } from 'react-native';

import type { Schema } from '@/api/types';
import { Finding, Meter, Txt } from '@/design';
import { t } from '@/i18n/texts';

/** A budget in one look: how much of it is used, where the month will end, and a sentence only if something is wrong. */
export function BudgetSum({
  budget,
  name,
  whole = false,
}: {
  budget: Schema<'Budget'>;
  name: string;
  /** With what is expected and how often that was right. */
  whole?: boolean;
}) {
  const { budget: limit, spent, committed, left, forecast, outlook } = budget;
  const used = { ...spent, amount: spent.amount + committed.amount };
  const warning = t.budgets.outlook(outlook, limit, left, forecast?.likely ?? null);
  return (
    <View style={{ gap: 12 }}>
      {limit ? (
        <>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              columnGap: 16,
            }}
          >
            <Txt variant={whole ? 'heading' : 'body'}>{t.budgets.of(used, limit)}</Txt>
            {left ? <Txt tone="muted">{t.budgets.left(left)}</Txt> : null}
          </View>
          <Meter
            label={t.budgets.meterAloud(name, spent, limit, committed, left ?? limit)}
            budget={limit.amount}
            spent={spent.amount}
            submitted={committed.amount}
            {...(forecast
              ? { forecast: { low: forecast.low.amount, high: forecast.high.amount } }
              : null)}
          />
        </>
      ) : (
        <>
          <Txt variant={whole ? 'heading' : 'body'}>{t.money(used)}</Txt>
          <Txt tone="muted">{t.budgets.none(budget.month)}</Txt>
        </>
      )}
      {warning ? (
        <Finding
          severity={outlook === 'over' ? 'warn' : 'inform'}
          word={t.severity[outlook === 'over' ? 'warn' : 'inform']}
          title={warning}
        />
      ) : null}
      {whole && forecast ? (
        <View>
          <Txt>{t.budgets.expected(forecast.likely, forecast.low, forecast.high)}</Txt>
          <Txt variant="small" tone="muted">
            {t.budgets.tested(forecast.inside, forecast.tested)}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}
