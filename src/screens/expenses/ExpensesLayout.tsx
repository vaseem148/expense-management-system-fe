import { Slot } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { Page, useScreen } from '@/design';
import { Pages } from '@/frame/Pages';
import { go, usePath } from '@/frame/paths';
import { t } from '@/i18n/texts';

import { ExpensesList, Finder } from './ExpensesList';
import { useExpenses } from './useExpenses';

/** Wide screens show all expenses as a table, and beside an open one the list, so that the next is one click away. */
export function ExpensesLayout() {
  const { wide } = useScreen();
  const open = usePath().split('/')[2];
  if (!wide) return <Pages />;
  return open ? <Beside open={open} /> : <Slot />;
}

function Beside({ open }: { open: string }) {
  const { fullRail } = useScreen();
  const expenses = useExpenses();
  return (
    <Page
      head={{
        title: t.expenses.title,
        back: { label: t.home.allExpenses, onPress: () => go('/expenses') },
      }}
      width={1240}
      scroll={false}
      lap={false}
    >
      <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', gap: 24, marginBottom: -40 }}>
        <ScrollView
          style={{ width: fullRail ? 400 : 330, flexGrow: 0 }}
          contentContainerStyle={{ gap: 20, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <Finder expenses={expenses} />
          <ExpensesList expenses={expenses} chosen={open} />
        </ScrollView>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Slot />
        </View>
      </View>
    </Page>
  );
}
