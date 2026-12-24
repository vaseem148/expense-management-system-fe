import { type ComponentRef, useRef, useState } from 'react';
import { View } from 'react-native';

import type { Schema } from '@/api/types';
import { useGet } from '@/api/useApi';
import {
  Badge,
  Bars,
  Button,
  Chart,
  Empty,
  FilterChips,
  Money,
  Page,
  Row,
  Rows,
  SearchField,
  Section,
  Split,
  Stepper,
  Strip,
  Table,
  Txt,
  useScreen,
} from '@/design';
import { partsOf, quartersAround } from '@/desk/vat';
import { bringIntoView } from '@/device/bringIntoView';
import { t } from '@/i18n/texts';
import { Download } from '@/parts/Download';
import { Pager } from '@/parts/Pager';
import { ReceiptPicture } from '@/parts/ReceiptPicture';
import { useNames } from '@/parts/useNames';
import { Waiting } from '@/parts/Waiting';

import { DecideVat } from './DecideVat';
import { LineSheet } from './LineSheet';
import { looks } from './looks';

type VatLine = Schema<'VatLine'>;
type Status = Schema<'VatStatus'>;
type Sums = Schema<'QuarterSums'>;

const perPage = 50;
/** So many questions stand above the table; the others are found in it. */
const firstOnes = 6;

/** What of the VAT of a quarter comes back: the sums, what waits for a decision, and every line with its reason. */
export function VatScreen() {
  const quarters = useGet('/vat/quarters', {}, { live: 30_000 });
  const [wish, setWish] = useState<string | null>(null);
  const all = quarters.data?.items ?? [];
  const sums = all.find((one) => one.quarter === wish) ?? all[0];
  const { before, after } = quartersAround(all, sums?.quarter ?? '');
  return (
    <Page
      head={{
        title: t.vat.title,
        ...(sums
          ? {
              subtitle: t.range(sums.startsOn, sums.endsOn),
              children: (
                <Stepper
                  text={t.quarter(sums.quarter)}
                  before={before ? t.quarter(before) : t.act.previous}
                  after={after ? t.quarter(after) : t.act.next}
                  {...(before ? { onBefore: () => setWish(before) } : null)}
                  {...(after ? { onAfter: () => setWish(after) } : null)}
                />
              ),
              actions: (
                <Download
                  label={t.vat.download}
                  path={`/vat/quarters/${sums.quarter}/csv`}
                  name={`vat-${sums.quarter}.csv`}
                />
              ),
            }
          : null),
      }}
    >
      {!quarters.data ? (
        <Waiting query={quarters} kind="strip" />
      ) : !sums ? (
        <Empty icon="vat" title={t.vat.empty} />
      ) : (
        <Quarter key={sums.quarter} sums={sums} />
      )}
    </Page>
  );
}

function Quarter({ sums }: { sums: Sums }) {
  const { wide } = useScreen();
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<string | null>(null);
  const table = useRef<ComponentRef<typeof View>>(null);
  const q = search.trim();
  const report = useGet(
    '/vat/quarters/{quarter}',
    {
      path: { quarter: sums.quarter },
      query: {
        page,
        limit: perPage,
        ...(status === 'all' ? null : { status }),
        ...(q ? { q } : null),
      },
    },
    { live: 20_000, keep: true },
  );
  const waiting = useGet(
    '/vat/quarters/{quarter}',
    { path: { quarter: sums.quarter }, query: { status: 'review', limit: firstOnes } },
    { live: 20_000, when: sums.review.count > 0 },
  );
  if (!sums.lines) return <Empty icon="vat" title={t.vat.empty} />;
  const lines = report.data?.items ?? [];
  const toDecide = sums.review.count ? (waiting.data?.items ?? []) : [];
  const line = [...lines, ...toDecide].find((one) => one.expenseId === opened) ?? null;
  const counts = { ...countsOf(sums), all: sums.lines };
  const choose = (next: Status | 'all') => {
    setStatus(next);
    setPage(1);
  };
  return (
    <>
      <View
        style={wide ? { flexDirection: 'row', alignItems: 'flex-start', gap: 24 } : { gap: 20 }}
      >
        <View style={wide ? { flex: 3, minWidth: 0 } : null}>
          <Sum sums={sums} />
        </View>
        <View style={wide ? { flex: 2, minWidth: 0 } : null}>
          <ByCategory items={report.data?.categories ?? []} />
        </View>
      </View>

      {toDecide.length ? (
        <Section title={t.vat.toDecide} count={sums.review.count}>
          <View
            role="list"
            style={wide ? { flexDirection: 'row', flexWrap: 'wrap', gap: 20 } : { gap: 16 }}
          >
            {toDecide.map((one) => (
              <View role="listitem" key={one.expenseId} style={wide ? { width: 440 } : null}>
                <ToDecide line={one} onOpen={() => setOpened(one.expenseId)} />
              </View>
            ))}
          </View>
          {sums.review.count > toDecide.length ? (
            <View style={{ flexDirection: 'row' }}>
              <Button
                kind="quiet"
                size="small"
                label={`${t.act.showAll} ${t.number(sums.review.count)}`}
                onPress={() => {
                  choose('review');
                  bringIntoView(table.current);
                }}
              />
            </View>
          ) : null}
        </Section>
      ) : null}

      <View ref={table}>
        <Section title={t.count.lines(sums.lines)}>
          <View
            style={
              wide
                ? {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 16,
                    justifyContent: 'space-between',
                  }
                : { gap: 12 }
            }
          >
            <FilterChips
              label={t.vat.table.status}
              value={status}
              onChange={choose}
              items={(['all', 'recoverable', 'blocked', 'evidence_missing', 'review'] as const).map(
                (value) => ({
                  value,
                  label: value === 'all' ? t.vat.all : t.vatStatus[value],
                  count: counts[value],
                }),
              )}
            />
            <View style={wide ? { width: 280 } : null}>
              <SearchField
                label={t.vat.search}
                value={search}
                onChange={(text) => {
                  setSearch(text);
                  setPage(1);
                }}
                clear={t.act.clear}
              />
            </View>
          </View>
          {!report.data ? (
            <Waiting query={report} />
          ) : !lines.length ? (
            <Empty icon="search" title={q ? t.page.nothingMatches(q) : t.vat.empty} />
          ) : wide ? (
            <Lines lines={lines} opened={opened} onOpen={setOpened} />
          ) : (
            <Strip padded={false}>
              <Rows>
                {lines.map((one) => (
                  <Row
                    key={one.expenseId}
                    title={one.supplier}
                    subtitle={[
                      t.day(one.spentOn),
                      t.vat.trn(one.invoice.trn),
                      t.invoiceKind[one.invoice.kind],
                    ].join(' · ')}
                    trailing={
                      <>
                        <Money amount={one.vat.onReceipt.amount} currency="AED" />
                        <StatusBadge status={one.vat.status} />
                      </>
                    }
                    onPress={() => setOpened(one.expenseId)}
                  />
                ))}
              </Rows>
            </Strip>
          )}
          <Pager page={page} limit={perPage} total={report.data?.total ?? 0} onPage={setPage} />
        </Section>
      </View>
      <Txt variant="small" tone="muted">
        {t.vat.foot}
      </Txt>
      <LineSheet line={line} open={opened !== null} onClose={() => setOpened(null)} />
    </>
  );
}

const countsOf = (sums: Sums): Record<Status, number> => ({
  recoverable: sums.reclaimed.count,
  blocked: sums.blocked.count,
  evidence_missing: sums.evidenceMissing.count,
  review: sums.review.count,
  no_vat: 0,
});

/** The money of the quarter as a receipt: what comes back large, below it where the rest went. */
function Sum({ sums }: { sums: Sums }) {
  const names = {
    recoverable: t.vat.reclaimed,
    blocked: t.vat.blocked,
    evidence_missing: t.vat.missing,
    review: t.vat.toDecide,
  };
  const parts = partsOf(sums)
    .filter((part) => part.tally.count > 0)
    .map((part) => ({
      key: part.status,
      label: names[part.status],
      note: t.count.lines(part.tally.count),
      value: part.tally.total.amount,
      tone: looks[part.status].part,
    }));
  return (
    <Strip>
      <View style={{ gap: 4, marginBottom: 14 }}>
        <Txt variant="strong">{t.vat.reclaimed}</Txt>
        <View style={{ flexDirection: 'row' }}>
          <Money variant="print-total" amount={sums.reclaimed.total.amount} currency="AED" />
        </View>
        {sums.running ? (
          <Txt variant="small" tone="muted">
            {t.vat.running}
          </Txt>
        ) : null}
      </View>
      <Split
        label={parts
          .map((part) => `${part.label}: ${t.money({ amount: part.value, currency: 'AED' })}`)
          .join(', ')}
        parts={parts}
      />
    </Strip>
  );
}

function ByCategory({ items }: { items: Schema<'VatReport'>['categories'] }) {
  const { category } = useNames();
  if (!items.length) return null;
  const bars = items.slice(0, 6).map((one) => ({
    key: one.categoryId,
    label: category(one.categoryId),
    value: one.reclaimed.amount,
  }));
  return (
    <Strip>
      <Chart
        title={t.vat.byCategory}
        words={{ table: t.act.showAsTable, chart: t.act.showAsChart }}
        table={{
          head: [t.budgets.category, t.vat.reclaimed, t.vat.lost],
          rows: items.map((one) => [
            category(one.categoryId),
            t.money(one.reclaimed),
            t.money(one.lost),
          ]),
        }}
      >
        <Bars bars={bars} />
      </Chart>
    </Strip>
  );
}

const StatusBadge = ({ status }: { status: Status }) => (
  <Badge tone={looks[status].tone} icon={looks[status].icon} label={t.vatStatus[status]} />
);

/** A line that the law leaves to a person: the question, and the two answers. */
function ToDecide({ line, onOpen }: { line: VatLine; onOpen: () => void }) {
  const { wide } = useScreen();
  return (
    <Strip padded={false}>
      <Row
        title={line.supplier}
        subtitle={`${t.day(line.spentOn)} · ${t.pick(line.owner.name)}`}
        trailing={<Money amount={line.vat.onReceipt.amount} currency="AED" />}
        onPress={onOpen}
      />
      <View style={{ paddingHorizontal: wide ? 24 : 16, paddingBottom: 18, gap: 12 }}>
        {line.vat.reasons.slice(0, 1).map((reason) => (
          <Txt key={reason.code}>{t.vatReason(reason)}</Txt>
        ))}
        <DecideVat line={line} />
      </View>
    </Strip>
  );
}

function Lines({
  lines,
  opened,
  onOpen,
}: {
  lines: readonly VatLine[];
  opened: string | null;
  onOpen: (id: string) => void;
}) {
  const words = t.vat.table;
  return (
    <Table
      label={t.vat.title}
      rows={lines}
      keyOf={(line) => line.expenseId}
      opened={opened}
      onOpen={(line) => onOpen(line.expenseId)}
      columns={[
        {
          key: 'date',
          title: words.date,
          width: 76,
          cell: (line) => <Txt>{t.day(line.spentOn)}</Txt>,
        },
        {
          key: 'shop',
          title: words.shop,
          flex: 2,
          cell: (line) => (
            <Txt variant="strong" lines={1}>
              {line.supplier}
            </Txt>
          ),
        },
        {
          key: 'trn',
          title: words.trn,
          width: 158,
          cell: (line) => <Txt variant="print-small">{line.invoice.trn || '–'}</Txt>,
        },
        {
          key: 'invoice',
          title: words.invoice,
          flex: 1,
          cell: (line) => (
            <Txt variant="print-small" lines={1}>
              {line.invoice.number || '–'}
            </Txt>
          ),
        },
        {
          key: 'net',
          title: words.net,
          width: 104,
          end: true,
          cell: (line) => <Money amount={line.net.amount} currency="AED" bare />,
        },
        {
          key: 'vat',
          title: words.vat,
          width: 90,
          end: true,
          cell: (line) => <Money amount={line.vat.onReceipt.amount} currency="AED" bare />,
        },
        {
          key: 'status',
          title: words.status,
          width: 176,
          cell: (line) => <StatusBadge status={line.vat.status} />,
        },
        {
          key: 'proof',
          title: words.proof,
          width: 56,
          cell: (line) => (
            <ReceiptPicture
              receiptId={line.receiptId}
              shop={line.supplier}
              width={32}
              height={40}
            />
          ),
        },
      ]}
    />
  );
}
