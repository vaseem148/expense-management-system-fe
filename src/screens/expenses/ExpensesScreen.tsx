import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { Button, Page, useScreen } from '@/design';
import { t } from '@/i18n/texts';

import { ExpensesList, Finder } from './ExpensesList';
import { ExpensesOrClaims } from './ExpensesOrClaims';
import { ExpensesTable } from './ExpensesTable';
import { type Show, shows, useExpenses, useFilter } from './useExpenses';
import { usePicking } from './usePicking';
import { Waiting } from './Waiting';

export function ExpensesScreen() {
  const { wide } = useScreen();
  const asked = useLocalSearchParams<{ show?: string }>().show;
  useEffect(() => {
    if (shows.includes(asked as Show)) useFilter.setState({ show: asked as Show, q: '' });
  }, [asked]);
  const expenses = useExpenses();
  const { picked, setPicked, begin, toggle, machine, sheet } = usePicking(expenses);
  const select =
    picked || !expenses.countOf('loose') ? null : (
      <Button
        kind={wide ? 'quiet' : 'plain'}
        size={wide ? 'normal' : 'small'}
        label={t.act.select}
        onPress={() => begin()}
      />
    );
  return (
    <Page
      width={1240}
      lap={false}
      head={{
        title: t.expenses.title,
        actions: select,
        ...(wide ? null : { children: <ExpensesOrClaims here="expenses" /> }),
      }}
      actions={machine}
    >
      <Waiting />
      {expenses.none ? null : <Finder expenses={expenses} row={wide} />}
      {wide ? (
        <ExpensesTable expenses={expenses} picked={picked} onPick={setPicked} />
      ) : (
        <ExpensesList
          expenses={expenses}
          picked={picked}
          onPick={({ id }) => toggle(id)}
          {...(picked ? null : { onHold: ({ id }) => begin(id) })}
        />
      )}
      {sheet}
    </Page>
  );
}
