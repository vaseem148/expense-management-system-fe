import { useState } from 'react';
import { View } from 'react-native';

import { useMe } from '@/api/session';
import type { Schema } from '@/api/types';
import { useGet } from '@/api/useApi';
import {
  Bars,
  Burn,
  Button,
  Chart,
  Columns,
  Money,
  Page,
  Row,
  Rows,
  Section,
  Strip,
  useScreen,
} from '@/design';
import { lastDayOf } from '@/desk/budgets';
import { burnOf } from '@/desk/burn';
import { backTo, link } from '@/frame/paths';
import { today } from '@/i18n/format';
import { t } from '@/i18n/texts';
import { useNames } from '@/parts/useNames';
import { Waiting } from '@/parts/Waiting';

import { BudgetSum } from './BudgetSum';
import { MonthStepper } from './MonthStepper';
import { SetBudget } from './SetBudget';

type Detail = Schema<'BudgetDetail'>;

/** One department in a month: how it stands, how it got there day by day, and where the money went. */
export function BudgetPage({
  department: id,
  start,
  own = false,
}: {
  department: string;
  start: string;
  /** The page of a manager: there is no list to go back to. */
  own?: boolean;
}) {
  const { wide } = useScreen();
  const me = useMe();
  const names = useNames();
  const [month, setMonth] = useState(start);
  const [changing, setChanging] = useState(false);
  const [openings, setOpenings] = useState(0);
  const detail = useGet(
    '/budgets/{departmentId}/{month}',
    { path: { departmentId: id, month } },
    { live: 20_000 },
  );
  const name = names.department(id);
  const budget = detail.data?.budget;
  const may = me.can.includes('set_budgets') && budget;
  return (
    <Page
      head={{
        title: name || t.budgets.title,
        ...(own
          ? null
          : {
              back: {
                label: t.act.backTo(t.budgets.title),
                onPress: () => backTo(`/budgets?month=${month}`),
              },
            }),
        children: <MonthStepper month={month} onChange={setMonth} />,
        ...(may
          ? {
              actions: (
                <Button
                  kind="quiet"
                  size={wide ? 'normal' : 'small'}
                  label={budget.budget ? t.budgets.change : t.budgets.set}
                  onPress={() => {
                    setOpenings(openings + 1);
                    setChanging(true);
                  }}
                />
              ),
            }
          : null),
      }}
    >
      {!detail.data || !budget ? (
        <Waiting query={detail} kind="strip" />
      ) : (
        <>
          <Strip>
            <BudgetSum whole budget={budget} name={name} />
          </Strip>
          <DayByDay detail={detail.data} name={name} />
          <View style={wide ? { flexDirection: 'row', gap: 24 } : { gap: 20 }}>
            <View style={wide ? { flex: 1, minWidth: 0 } : null}>
              <ByCategory detail={detail.data} />
            </View>
            <View style={wide ? { flex: 1, minWidth: 0 } : null}>
              <TwelveMonths detail={detail.data} />
            </View>
          </View>
          <Largest department={id} month={month} />
          {may ? (
            <SetBudget
              // New for every opening, but not when somebody else saves meanwhile: what was typed stays, with the reason.
              key={openings}
              open={changing}
              department={id}
              budget={budget}
              onClose={() => setChanging(false)}
            />
          ) : null}
        </>
      )}
    </Page>
  );
}

const words = () => ({ table: t.act.showAsTable, chart: t.act.showAsChart });
const sum = (amount: number) => t.money({ amount, currency: 'AED' });

function DayByDay({ detail, name }: { detail: Detail; name: string }) {
  const { budget, forecast } = detail.budget;
  const days = burnOf(detail, today());
  if (!days.some((day) => day.spent !== undefined)) return null;
  const title =
    budget && forecast
      ? t.budgets.willEnd(name, {
          amount: forecast.likely.amount - budget.amount,
          currency: 'AED',
        })
      : t.budgets.dayByDay;
  return (
    <Strip>
      <Chart
        title={title}
        words={words()}
        legend={[
          { label: t.budgets.spent, tone: 'ink' },
          ...(forecast ? [{ label: t.budgets.expectedShort, tone: 'chart-1' as const }] : []),
        ]}
        table={{
          head: [t.budgets.day, t.budgets.spent],
          rows: days
            .filter((day) => day.spent !== undefined)
            .map((day) => [t.day(day.day), sum(day.spent!)]),
        }}
      >
        <Burn
          label={title}
          days={days.map(({ day, ...rest }) => ({ name: t.day(day), ...rest }))}
          {...(budget ? { budget: { value: budget.amount, label: t.budgets.limit } } : null)}
        />
      </Chart>
    </Strip>
  );
}

function ByCategory({ detail }: { detail: Detail }) {
  const { category } = useNames();
  const named = detail.categories.map((one) => ({
    key: one.categoryId ?? 'none',
    label: one.categoryId ? category(one.categoryId) : t.budgets.withoutCategory,
    value: one.total.amount,
  }));
  if (!named.length) return null;
  return (
    <Strip>
      <Chart
        title={t.budgets.byCategory}
        words={words()}
        table={{
          head: [t.budgets.category, t.budgets.spent],
          rows: named.map((one) => [one.label, sum(one.value)]),
        }}
      >
        <Bars bars={named.slice(0, 7)} />
      </Chart>
    </Strip>
  );
}

function TwelveMonths({ detail }: { detail: Detail }) {
  const { budget, month, spent } = detail.budget;
  const all = [...detail.months, { month, spent, budget }];
  if (detail.months.length === 0) return null;
  return (
    <Strip>
      <Chart
        title={t.budgets.twelveMonths}
        words={words()}
        table={{
          head: [t.budgets.month, t.budgets.spent, t.budgets.limit],
          rows: all.map((one) => [
            t.month(one.month),
            t.money(one.spent),
            one.budget ? t.money(one.budget) : '–',
          ]),
        }}
      >
        <Columns
          columns={all.map((one) => ({
            name: t.monthName(one.month).slice(0, 3),
            full: t.month(one.month),
            value: one.spent.amount,
            now: one.month === month,
          }))}
          {...(budget ? { limit: { value: budget.amount, label: t.budgets.limit } } : null)}
        />
      </Chart>
    </Strip>
  );
}

function Largest({ department, month }: { department: string; month: string }) {
  const { category } = useNames();
  const company = useMe().can.includes('see_company');
  const list = useGet('/expenses', {
    query: {
      scope: company ? 'company' : 'team',
      departmentId: department,
      from: `${month}-01`,
      to: lastDayOf(month),
      sort: 'highest',
      limit: 10,
    },
  });
  const items = list.data?.items ?? [];
  if (list.data && !items.length) return null;
  return (
    <Section title={t.budgets.largest}>
      {list.data ? (
        <Strip padded={false}>
          <Rows>
            {items.map((one) => (
              <Row
                key={one.id}
                title={one.merchant}
                subtitle={[
                  t.day(one.spentOn),
                  t.pick(one.owner.name),
                  ...(one.categoryId ? [category(one.categoryId)] : []),
                ].join(' · ')}
                trailing={<Money amount={one.amount.amount} currency={one.amount.currency} />}
                {...link(`/expenses/${one.id}`)}
              />
            ))}
          </Rows>
        </Strip>
      ) : (
        <Waiting query={list} />
      )}
    </Section>
  );
}
