import { useReference } from '@/api/reference';
import type { Home } from '@/api/types';
import { Bars, Chart, formatAmount, Section, Strip } from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { BudgetSum } from '@/screens/budgets/BudgetSum';

/** The budget of the own department, or of all together. */
export function BudgetNow({ home }: { home: Home }) {
  const { department } = useReference();
  const { budget } = home;
  if (!budget) return null;
  const { departmentId } = budget;
  const name = departmentId ? department(departmentId) : null;
  return (
    <Section
      title={departmentId ? t.home.department : t.home.company}
      action={{
        label: t.nav.budgets,
        onPress: () => go(departmentId ? `/budgets/${departmentId}` : '/budgets'),
      }}
    >
      <Strip>
        <BudgetSum
          budget={budget}
          name={departmentId ? (name ? t.pick(name) : '') : t.budgets.together}
          whole
        />
      </Strip>
    </Section>
  );
}

/** What the month went for, the largest first. The table has all of it. */
export function WhatFor({ month }: Pick<Home, 'month'>) {
  const { category } = useReference();
  const parts = [...month.categories]
    .sort((one, other) => other.total.amount - one.total.amount)
    .map(({ categoryId, total, count }) => {
      const its = category(categoryId);
      return {
        key: categoryId ?? 'none',
        label: its ? t.pick(its.name) : t.budgets.withoutCategory,
        value: total.amount,
        count,
      };
    });
  if (parts.length < 2) return null;
  return (
    <Strip>
      <Chart
        title={t.home.categories}
        words={{ table: t.act.showAsTable, chart: t.act.showAsChart }}
        table={{
          head: [t.budgets.category, t.nav.expenses, 'AED'],
          rows: parts.map((part) => [
            part.label,
            String(part.count),
            formatAmount(part.value, 'AED'),
          ]),
        }}
      >
        <Bars bars={parts.slice(0, 6)} />
      </Chart>
    </Strip>
  );
}
