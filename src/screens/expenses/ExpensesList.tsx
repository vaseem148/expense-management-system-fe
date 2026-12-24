import { View } from 'react-native';

import type { ExpenseSummary } from '@/api/types';
import {
  Bones,
  Button,
  Empty,
  FilterChips,
  Money,
  Problem,
  Rows,
  SearchField,
  Strip,
  Txt,
  useScreen,
} from '@/design';
import { link } from '@/frame/paths';
import { t } from '@/i18n/texts';

import { ExpenseRow } from './ExpenseRow';
import { byMonth, shows, useFilter, type useExpenses } from './useExpenses';

type Expenses = ReturnType<typeof useExpenses>;

/** Search and filter: the same over the rows of the phone and over the table. */
export function Finder({ expenses, row = false }: { expenses: Expenses; row?: boolean }) {
  const { show, q } = useFilter();
  const search = (
    <SearchField
      label={t.expenses.search}
      value={q}
      onChange={(next) => useFilter.setState({ q: next.trim() })}
      clear={t.act.clear}
    />
  );
  return (
    <View style={row ? { flexDirection: 'row', alignItems: 'center', gap: 20 } : { gap: 12 }}>
      {row ? <View style={{ width: 320 }}>{search}</View> : search}
      <View style={row ? { flex: 1, minWidth: 0 } : null}>
        <FilterChips
          label={t.act.filter}
          value={show}
          items={shows.map((value) => {
            const count = value === 'loose' || value === 'check' ? expenses.countOf(value) : 0;
            return { value, label: t.expenses.filter[value], ...(count ? { count } : null) };
          })}
          onChange={(next) => useFilter.setState({ show: next })}
        />
      </View>
    </View>
  );
}

/** What stands there instead of rows; null when there are rows. */
export function NoRows({ expenses: { list, items, none } }: { expenses: Expenses }) {
  const q = useFilter((filter) => filter.q);
  if (!list.data)
    return list.error ? (
      <Problem
        title={t.page.broken}
        text={t.problem(list.error)}
        action={{
          label: t.act.tryAgain,
          onPress: () => void list.refetch(),
          busy: list.isFetching,
        }}
        {...(list.error.requestId ? { code: t.page.request(list.error.requestId) } : null)}
      />
    ) : (
      <Bones label={t.page.loading} rows={6} />
    );
  if (none)
    return (
      <Empty
        icon="expense"
        title={t.expenses.empty}
        action={{ label: t.expenses.add, icon: 'capture', onPress: link('/capture').onPress }}
        link={{ label: t.home.trySample, onPress: link('/capture?sample=karak').onPress }}
      />
    );
  if (items.length > 0) return null;
  if (list.hasNextPage) return <Bones label={t.page.loading} rows={3} />;
  return (
    <Empty
      icon="search"
      title={q ? t.page.nothingMatches(q) : t.field.noChoice}
      link={{
        label: t.act.clear,
        onPress: () => useFilter.setState({ q: '', show: 'all' }),
      }}
    />
  );
}

/** One strip for each month, the newest first. */
export function ExpensesList({
  expenses,
  chosen = null,
  picked = null,
  onPick,
  onHold,
}: {
  expenses: Expenses;
  /** It is open beside the list. */
  chosen?: string | null;
  /** While expenses are being chosen for a claim. */
  picked?: ReadonlySet<string> | null;
  onPick?: (expense: ExpenseSummary) => void;
  onHold?: (expense: ExpenseSummary) => void;
}) {
  const { wide } = useScreen();
  const { list, items, complete } = expenses;
  return (
    <View style={{ gap: wide ? 22 : 18 }}>
      <NoRows expenses={expenses} />
      {byMonth(items, complete).map(({ month, items: rows, total }) => (
        <View key={month} style={{ gap: 8 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: 12,
              paddingHorizontal: wide ? 0 : 8,
            }}
          >
            <Txt variant="heading" level={2}>
              {t.month(month)}
            </Txt>
            {total === null ? null : <Money amount={total} variant="print" />}
          </View>
          <Strip padded={false}>
            <Rows>
              {rows.map((expense) => (
                <ExpenseRow
                  key={expense.id}
                  expense={expense}
                  selected={expense.id === chosen}
                  {...(picked ? { picked: picked.has(expense.id) } : null)}
                  onPick={() => onPick?.(expense)}
                  onHold={onHold && !expense.claim ? () => onHold(expense) : undefined}
                />
              ))}
            </Rows>
          </Strip>
        </View>
      ))}
      <Older list={list} />
    </View>
  );
}

export function Older({ list }: { list: Expenses['list'] }) {
  if (!list.hasNextPage) return null;
  return (
    <View style={{ alignItems: 'center' }}>
      <Button
        kind="quiet"
        label={t.act.showOlder}
        busy={list.isFetchingNextPage}
        onPress={() => void list.fetchNextPage()}
      />
    </View>
  );
}
