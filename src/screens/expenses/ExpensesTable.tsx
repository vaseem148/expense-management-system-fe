import { View } from 'react-native';

import { useReference } from '@/api/reference';
import type { ExpenseSummary } from '@/api/types';
import { CategoryIcon, Money, Table, Txt } from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';

import { OddSign } from './ExpenseRow';
import { NoRows, Older } from './ExpensesList';
import { useFilter, type useExpenses } from './useExpenses';

/** All expenses with everything that fits into one line. For wide screens. */
export function ExpensesTable({
  expenses,
  picked,
  onPick,
}: {
  expenses: ReturnType<typeof useExpenses>;
  picked: ReadonlySet<string> | null;
  onPick: (picked: ReadonlySet<string>) => void;
}) {
  const order = useFilter((filter) => filter.order);
  const { category } = useReference();
  const { items, list, complete } = expenses;
  const total = items.reduce((sum, { amountAed }) => sum + amountAed.amount, 0);
  if (items.length === 0) return <NoRows expenses={expenses} />;
  const words = t.expenses.table;
  return (
    <View style={{ gap: 16 }}>
      <Table<ExpenseSummary>
        label={t.expenses.title}
        rows={items}
        keyOf={({ id }) => id}
        onOpen={({ id }) => go(`/expenses/${id}`)}
        sort={
          order === 'highest'
            ? { key: 'amount', down: true }
            : { key: 'date', down: order === 'newest' }
        }
        onSort={({ key, down }) =>
          useFilter.setState({
            order: key === 'date' ? (down ? 'newest' : 'oldest') : down ? 'highest' : 'newest',
          })
        }
        {...(picked
          ? { picked, onPick, words: { all: t.expenses.pickAll, one: t.expenses.pickThis } }
          : null)}
        columns={[
          {
            key: 'date',
            title: words.date,
            width: 92,
            sortable: true,
            cell: ({ spentOn }) => <Txt variant="small">{t.day(spentOn)}</Txt>,
          },
          {
            key: 'shop',
            title: words.shop,
            flex: 2.2,
            cell: ({ merchant, categoryId, findings }) => (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <CategoryIcon category={category(categoryId)?.icon ?? null} size={32} />
                <Txt variant="strong" lines={1} style={{ flexShrink: 1 }}>
                  {merchant || t.expenses.noShop}
                </Txt>
                <OddSign findings={findings} />
              </View>
            ),
          },
          {
            key: 'category',
            title: words.category,
            flex: 1.4,
            cell: ({ categoryId }) => {
              const its = category(categoryId);
              return (
                <Txt variant="small" lines={1}>
                  {its ? t.pick(its.name) : t.capture.noCategory}
                </Txt>
              );
            },
          },
          {
            key: 'claim',
            title: words.claim,
            flex: 1.6,
            cell: ({ claim }) => (
              <Txt variant="small" lines={1} tone={claim ? 'ink' : 'muted'}>
                {claim?.title ?? t.expenses.notInClaim}
              </Txt>
            ),
          },
          {
            key: 'paidWith',
            title: words.paidWith,
            flex: 1.1,
            cell: ({ paidWith }) => (
              <Txt variant="small" lines={1}>
                {t.paidWith[paidWith]}
              </Txt>
            ),
          },
          {
            key: 'amount',
            title: words.amount,
            width: 130,
            end: true,
            sortable: true,
            cell: ({ amount, amountAed }) => (
              <View style={{ alignItems: 'flex-end' }}>
                <Money amount={amountAed.amount} bare />
                {amount.currency === 'AED' ? null : (
                  <Money
                    amount={amount.amount}
                    currency={amount.currency}
                    variant="print-small"
                    tone="muted"
                  />
                )}
              </View>
            ),
          },
        ]}
        foot={
          complete ? (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <Txt variant="small" tone="muted">
                {t.page.sumOf(items.length)}
              </Txt>
              <Money amount={total} variant="print" />
            </View>
          ) : null
        }
      />
      <Older list={list} />
    </View>
  );
}
