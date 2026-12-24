import { useState } from 'react';
import { View } from 'react-native';

import { useReference } from '@/api/reference';
import type { Claim } from '@/api/types';
import { useGet } from '@/api/useApi';
import { Bones, Button, CategoryIcon, Check, Empty, Money, Problem, Sheet, Txt } from '@/design';
import { link } from '@/frame/paths';
import { t } from '@/i18n/texts';

/** Expenses that are in no claim yet, to be put into this one. */
export function AddExpensesSheet({
  open,
  claim,
  busy,
  onAdd,
  onClose,
}: {
  open: boolean;
  claim: Claim;
  busy: boolean;
  onAdd: (expenseIds: string[]) => void;
  onClose: () => void;
}) {
  const [chosen, setChosen] = useState<string[]>([]);
  const loose = useGet('/expenses', { query: { claimed: false, limit: 100 } }, { when: open });
  const { category } = useReference();
  const items = loose.data?.items ?? [];
  const ids = chosen.filter((id) => items.some((one) => one.id === id));
  const close = () => {
    setChosen([]);
    onClose();
  };
  return (
    <Sheet
      open={open}
      title={t.claim.addExpenses}
      closeLabel={t.act.close}
      onClose={close}
      foot={
        items.length > 0 ? (
          <Button
            grow
            label={ids.length ? t.expenses.selected(ids.length) : t.claim.addExpenses}
            icon="plus"
            busy={busy}
            disabled={ids.length === 0}
            onPress={() => {
              setChosen([]);
              onAdd([...claim.expenses.map((one) => one.id), ...ids]);
            }}
          />
        ) : null
      }
    >
      {loose.data ? (
        items.length === 0 ? (
          <Empty
            icon="expense"
            title={t.expenses.empty}
            action={{ label: t.expenses.add, icon: 'capture', onPress: link('/capture').onPress }}
          />
        ) : (
          <View role="list" style={{ gap: 4 }}>
            {items.map((expense) => (
              <View role="listitem" key={expense.id}>
                <Check
                  label={`${expense.merchant || t.expenses.noShop}, ${t.money(expense.amountAed)}`}
                  value={ids.includes(expense.id)}
                  onChange={(on) =>
                    setChosen(on ? [...ids, expense.id] : ids.filter((id) => id !== expense.id))
                  }
                >
                  <View
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      minWidth: 0,
                    }}
                  >
                    <CategoryIcon category={category(expense.categoryId)?.icon ?? null} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt variant="strong" lines={1}>
                        {expense.merchant || t.expenses.noShop}
                      </Txt>
                      <Txt variant="small" tone="muted">
                        {t.day(expense.spentOn)}
                      </Txt>
                    </View>
                    <Money amount={expense.amountAed.amount} bare />
                  </View>
                </Check>
              </View>
            ))}
          </View>
        )
      ) : loose.error ? (
        <Problem
          title={t.page.broken}
          text={t.problem(loose.error)}
          action={{ label: t.act.tryAgain, onPress: () => void loose.refetch() }}
        />
      ) : (
        <Bones label={t.page.loading} rows={4} />
      )}
    </Sheet>
  );
}
