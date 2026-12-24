import { useState } from 'react';
import { View } from 'react-native';

import { Bars, Burn, Chart, Columns, Meter, Split } from '../charts';
import { Badge } from '../data';
import { formatDay } from '../dates';
import { ActionBar, MachineBar, type Place } from '../frame';
import { CategoryIcon } from '../icon';
import { formatAmount } from '../money';
import { Strip } from '../paper';
import { Button } from '../press';
import { useDesign, useScreen } from '../provider';
import { type Sort, Table } from '../table';
import { Money, Txt } from '../text';
import { type Part, Specimen } from './Specimen';

/** The year of the made-up company in whole dirhams, December up to the 24th. */
const year = [31200, 38900, 35400, 41800, 47300, 39600, 28400, 26100, 44700, 52300, 61900, 47600];
/** What was spent on each of the first 24 days of December. */
const perDay = [
  0, 3100, 900, 1800, 0, 0, 5200, 1400, 2300, 600, 4100, 0, 0, 3900, 2200, 1100, 2800, 700, 0, 0,
  6400, 3300, 5600, 2200,
];

function burnDays(name: (day: number) => string) {
  let spent = 0;
  return Array.from({ length: 31 }, (_, at) => {
    const day = at + 1;
    if (day <= 24) {
      spent += (perDay[at] ?? 0) * 100;
      return { name: name(day), spent };
    }
    const ahead = day - 24;
    return {
      name: name(day),
      low: spent + ahead * 105700,
      expected: spent + ahead * 160000,
      high: spent + ahead * 220000,
    };
  });
}

export function Charts({ w }: Part) {
  const { language } = useDesign();
  const { wide } = useScreen();
  const full = (at: number) =>
    formatDay(`2026-${String(at + 1).padStart(2, '0')}-01`, language, 'month');
  const days = burnDays((day) => formatDay(`2026-12-${String(day).padStart(2, '0')}`, language));
  const columns = year.map((value, at) => ({
    name: w.months[at]!,
    full: full(at),
    value: value * 100,
    now: at === 11,
  }));
  const meterLegend = [
    { label: w.spent, tone: 'ink' as const },
    { label: w.submitted, tone: 'chart-1' as const },
    { label: w.left, tone: 'sunken' as const },
  ];
  const bars = (['hotel', 'client_meal', 'flight', 'software', 'taxi'] as const).map((key, at) => ({
    key,
    label: w.options[key],
    value: [1842000, 1210500, 988000, 412000, 186600][at]!,
  }));
  const parts = w.split.map((label, at) => ({
    key: label,
    label,
    note: w.splitNotes[at],
    value: [841235, 126400, 41800][at]!,
    tone: (['ink', 'chart-2', 'chart-3'] as const)[at]!,
  }));
  const money = (value: number) => formatAmount(value, 'AED');
  return (
    <>
      <Specimen name="Chart, Meter">
        <Strip>
          <Chart
            title={w.meterTitle}
            legend={meterLegend}
            words={w.chartWords}
            table={{
              head: [w.partHead, 'AED'],
              rows: [
                [w.spent, money(4760000)],
                [w.submitted, money(320000)],
                [w.left, money(920000)],
              ],
            }}
          >
            <Meter
              label={w.meterLabel}
              budget={6000000}
              spent={4760000}
              submitted={320000}
              forecast={{ low: 5500000, high: 6300000 }}
            />
          </Chart>
          <View style={{ height: 24 }} />
          <Txt variant="strong" style={{ fontFamily: 'Cairo-700' }}>
            {w.overTitle}
          </Txt>
          <View style={{ height: 12 }} />
          <Meter label={w.overLabel} budget={6000000} spent={6410000} />
          <View style={{ height: 24 }} />
          <Meter label={w.meterLabel} budget={6000000} spent={4760000} added={231000} />
          <View style={{ height: 24 }} />
          <Meter label={w.meterLabel} budget={6000000} spent={4760000} submitted={320000} slim />
        </Strip>
      </Specimen>
      <Specimen name="Columns">
        <Strip>
          <Chart
            title={w.columnsTitle}
            words={w.chartWords}
            table={{
              head: [w.monthHead, 'AED'],
              rows: columns.map((column) => [column.full, money(column.value)]),
            }}
          >
            <Columns columns={columns} limit={{ value: 6000000, label: w.budget }} />
          </Chart>
        </Strip>
      </Specimen>
      <Specimen name="Burn">
        <Strip>
          <Chart
            title={w.burnTitle}
            legend={[
              { label: w.spent, tone: 'ink' },
              { label: w.expected, tone: 'chart-wash' },
            ]}
            words={w.chartWords}
            table={{
              head: [w.dayHead, w.spent],
              rows: days
                .filter((day) => day.spent !== undefined)
                .map((day) => [day.name, money(day.spent!)]),
            }}
          >
            <Burn label={w.burnTitle} days={days} budget={{ value: 6000000, label: w.budget }} />
          </Chart>
        </Strip>
      </Specimen>
      <Specimen name="Bars">
        <Strip>
          <Chart
            title={w.barsTitle}
            words={w.chartWords}
            table={{
              head: [w.category, 'AED'],
              rows: bars.map((bar) => [bar.label, money(bar.value)]),
            }}
          >
            <Bars bars={bars} onPress={() => undefined} />
          </Chart>
        </Strip>
      </Specimen>
      <Specimen name="Split" full>
        <Strip>
          <Chart
            title={w.splitTitle}
            words={w.chartWords}
            table={{
              head: [w.partHead, 'AED'],
              rows: parts.map((part) => [part.label, money(part.value)]),
            }}
          >
            <Split label={w.splitTitle} parts={parts} />
          </Chart>
        </Strip>
      </Specimen>
      {wide ? <Expenses w={w} /> : null}
    </>
  );
}

const expenses = [
  {
    id: 'a',
    day: '2026-12-23',
    shop: 'Karak House',
    category: 'client_meal',
    amount: 26600,
    vat: 1267,
  },
  {
    id: 'b',
    day: '2026-12-21',
    shop: 'Marina Grid Hotel',
    category: 'hotel',
    amount: 124000,
    vat: 5905,
  },
  { id: 'c', day: '2026-12-19', shop: 'Falcon Road Taxi', category: 'taxi', amount: 8600, vat: 0 },
  {
    id: 'd',
    day: '2026-12-18',
    shop: 'Cloud Harbour',
    category: 'software',
    amount: 32680,
    vat: 0,
  },
] as const;

function Expenses({ w }: Part) {
  const { language } = useDesign();
  const [sort, setSort] = useState<Sort>({ key: 'date', down: true });
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set(['b']));
  const [opened, setOpened] = useState<string | null>('c');
  const rows = [...expenses].sort((a, b) => {
    const by =
      sort.key === 'amount'
        ? a.amount - b.amount
        : sort.key === 'shop'
          ? a.shop.localeCompare(b.shop)
          : a.day.localeCompare(b.day);
    return sort.down ? -by : by;
  });
  const sum = expenses.reduce((all, row) => all + row.amount, 0);
  return (
    <Specimen name="Table" full>
      <Table
        label={w.table.label}
        rows={rows}
        keyOf={(row) => row.id}
        opened={opened}
        onOpen={(row) => setOpened(row.id)}
        sort={sort}
        onSort={setSort}
        picked={picked}
        onPick={setPicked}
        words={{ all: w.table.all, one: w.table.one }}
        columns={[
          {
            key: 'date',
            title: w.table.date,
            width: 84,
            sortable: true,
            cell: (row) => <Txt variant="small">{formatDay(row.day, language)}</Txt>,
          },
          {
            key: 'shop',
            title: w.table.shop,
            flex: 2,
            sortable: true,
            cell: (row) => (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <CategoryIcon category={row.category} size={32} />
                <Txt variant="strong" lines={1}>
                  {row.shop}
                </Txt>
              </View>
            ),
          },
          {
            key: 'category',
            title: w.table.category,
            flex: 1.4,
            cell: (row) => <Txt lines={1}>{w.options[row.category]}</Txt>,
          },
          {
            key: 'state',
            title: w.table.state,
            flex: 1.3,
            cell: (row) =>
              row.id === 'c' ? (
                <Badge label={w.states.draft} icon="edit" />
              ) : (
                <Badge label={w.states.submitted} icon="hourglass" tone="wait" />
              ),
          },
          {
            key: 'vat',
            title: w.table.vat,
            width: 90,
            end: true,
            cell: (row) => <Money amount={row.vat} bare variant="print-small" tone="muted" />,
          },
          {
            key: 'amount',
            title: w.table.amount,
            width: 120,
            end: true,
            sortable: true,
            cell: (row) => <Money amount={row.amount} bare />,
          },
        ]}
        foot={
          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Txt variant="strong">{w.table.sum}</Txt>
            <Money amount={sum} variant="print-large" />
          </View>
        }
      />
    </Specimen>
  );
}

export function Machine({ w, places }: Part & { places: readonly Place[] }) {
  const [active, setActive] = useState('home');
  return (
    <>
      <Specimen name="MachineBar">
        <View
          className="bg-counter"
          style={{ paddingTop: 48, alignSelf: 'center', width: '100%', maxWidth: 420 }}
        >
          <MachineBar
            label="MachineBar"
            places={places}
            active={active}
            onGo={setActive}
            capture={{ label: w.add, onPress: () => undefined }}
          />
        </View>
      </Specimen>
      <Specimen name="ActionBar">
        <View className="bg-page" style={{ paddingTop: 48 }}>
          <ActionBar
            note={
              <Txt variant="small" tone="machine-muted">
                {w.waiting}
              </Txt>
            }
          >
            <Button kind="machine-quiet" label={w.buttons.ask} grow />
            <Button kind="machine" label={w.buttons.approve} grow />
          </ActionBar>
        </View>
      </Specimen>
    </>
  );
}
