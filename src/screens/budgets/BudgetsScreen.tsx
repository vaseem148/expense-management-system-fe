import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useMe } from '@/api/session';
import { useGet } from '@/api/useApi';
import { Page, Strip, Txt, useScreen } from '@/design';
import { byDanger } from '@/desk/budgets';
import { link } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { useNames } from '@/parts/useNames';
import { Waiting } from '@/parts/Waiting';

import { BudgetPage } from './BudgetPage';
import { BudgetSum } from './BudgetSum';
import { monthOfAddress, MonthStepper } from './MonthStepper';

/** Finance sees all departments beside each other. A manager has one, so its page opens at once. */
export function BudgetsScreen() {
  const me = useMe();
  const { month } = useLocalSearchParams<{ month?: string }>();
  if (me.can.includes('see_company')) return <AllBudgets start={monthOfAddress(month)} />;
  return <BudgetPage department={me.person.departmentId} start={monthOfAddress(month)} own />;
}

export function AllBudgets({ start }: { start: string }) {
  const { wide, fullRail } = useScreen();
  const { department } = useNames();
  const [month, setMonth] = useState(start);
  const budgets = useGet('/budgets', { query: { month } }, { live: 20_000, keep: true });
  const inRow = fullRail ? 3 : wide ? 2 : 1;
  return (
    <Page
      head={{
        title: t.budgets.title,
        children: <MonthStepper month={month} onChange={setMonth} />,
      }}
    >
      {!budgets.data ? (
        <Waiting query={budgets} kind="strip" />
      ) : (
        <>
          <Strip>
            <Txt variant="strong">{t.budgets.together}</Txt>
            <BudgetSum whole budget={budgets.data.total} name={t.budgets.together} />
          </Strip>
          <View role="list" style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -10 }}>
            {byDanger(budgets.data.items).map((one) => {
              const name = department(one.departmentId ?? '');
              return (
                <View
                  role="listitem"
                  key={one.departmentId}
                  style={{ width: `${100 / inRow}%`, padding: 10 }}
                >
                  <Pressable
                    role="link"
                    aria-label={name}
                    {...link(`/budgets/${one.departmentId}?month=${month}`)}
                  >
                    <Strip>
                      <Txt variant="heading" level={2}>
                        {name}
                      </Txt>
                      <BudgetSum budget={one} name={name} />
                    </Strip>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </>
      )}
    </Page>
  );
}
