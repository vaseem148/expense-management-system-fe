import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { View } from 'react-native';

import { useMe } from '@/api/session';
import type { Schema } from '@/api/types';
import { readAgain, useGet } from '@/api/useApi';
import {
  Bones,
  CardFace,
  Empty,
  NoticeBar,
  Page,
  SearchField,
  Segments,
  SelectField,
  Strip,
  Txt,
  useScreen,
  useToast,
} from '@/design';
import { addMonths } from '@/desk/budgets';
import { listenToPins, sendPins, usePins } from '@/desk/pins';
import { notCountedYet } from '@/desk/resting';
import { onLeaving } from '@/device/leaving';
import { today } from '@/i18n/format';
import { t } from '@/i18n/texts';

import { Board } from './Board';
import { Matched } from './Matched';
import { PaymentSheet } from './PaymentSheet';
import { Private } from './Private';
import { ToDo } from './ToDo';
import { type Filter, noFilter } from './useCards';

type View_ = 'open' | 'matched' | 'private';

/** Card payments and their receipts. Employees and managers see their own card, finance all of them. */
export function CardsScreen() {
  const { wide } = useScreen();
  const me = useMe();
  const everybody = me.can.includes('see_company');
  const [view, setView] = useState<View_>('open');
  const [filter, setFilter] = useState<Filter>(noFilter);
  const [payment, setPayment] = useState<string | null>(null);
  const cards = useGet('/cards', {}, { live: 20_000 });
  usePinsGoOut();

  // A manager is told about the cards of the team too, but works on the own one here.
  const items = cards.data?.items.filter((one) => everybody || one.card.holder.id === me.person.id);
  const pinned = usePins(({ made }) =>
    notCountedYet(made, cards.dataUpdatedAt, ({ action }) => action === 'match'),
  );
  const open = Math.max(0, (items ?? []).reduce((sum, one) => sum + one.open.count, 0) - pinned);
  const segments = (['open', 'matched', 'private'] as const).map((value) => ({
    value,
    label: t.cards.segments[value],
    ...(value === 'open' && open ? { count: open } : null),
  }));
  const board = wide && everybody && view === 'open';
  const lists = {
    open: board ? (
      <Board
        filter={filter}
        holderId={items?.find((one) => one.card.id === filter.cardId)?.card.holder.id ?? null}
        onOpen={setPayment}
      />
    ) : (
      <ToDo everybody={everybody} filter={filter} onOpen={setPayment} />
    ),
    matched: (
      <Matched
        // Another filter begins at the first page again.
        key={JSON.stringify(filter)}
        everybody={everybody}
        filter={filter}
        onOpen={setPayment}
      />
    ),
    private: <Private everybody={everybody} onOpen={setPayment} />,
  };
  const nobody = !everybody && items?.length === 0;
  return (
    <Page
      head={{
        title: everybody ? t.cards.title : t.cards.own,
        children: nobody ? null : (
          <Segments
            label={t.cards.title}
            items={segments}
            value={view}
            onChange={setView}
            tone="on-counter"
          />
        ),
      }}
      notice={<Stuck />}
      width={board ? 1440 : undefined}
      scroll={!board}
      // The private list begins with a title, not with paper.
      lap={view !== 'private'}
    >
      {nobody ? (
        <Empty icon="card" title={t.cards.noCard} />
      ) : (
        <>
          {everybody && view !== 'private' ? (
            <Filters cards={items ?? []} filter={filter} onChange={setFilter} />
          ) : null}
          {everybody || view !== 'open' ? null : <OwnCards items={items ?? null} />}
          {lists[view]}
        </>
      )}
      <PaymentSheet id={payment} everybody={everybody} onClose={() => setPayment(null)} />
    </Page>
  );
}

/** What was pinned or refused goes out at the latest when these pages are left. */
function usePinsGoOut(): void {
  const queries = useQueryClient();
  const toast = useToast();
  useEffect(
    () =>
      listenToPins({
        tell: (text) => toast({ text }),
        answered: () => void readAgain(queries),
      }),
    [queries, toast],
  );
  useEffect(() => {
    const stop = onLeaving(() => void sendPins());
    return () => {
      stop();
      void sendPins();
    };
  }, []);
}

function Stuck() {
  const stuck = usePins((all) => all.stuck);
  if (!stuck) return null;
  return (
    <NoticeBar
      kind="marker"
      icon="no-network"
      text={t.problem({ code: 'no_answer' })}
      action={{ label: t.act.tryAgain, onPress: () => void sendPins() }}
    />
  );
}

function OwnCards({ items }: { items: Schema<'Card'>[] | null }) {
  const { wide } = useScreen();
  if (!items) return <Bones label={t.page.loading} kind="strip" rows={2} />;
  return items.map(({ card, spent, monthlyLimit }) => (
    <View
      key={card.id}
      style={wide ? { flexDirection: 'row', gap: 24, alignItems: 'center' } : { gap: 12 }}
    >
      <View style={{ width: wide ? 300 : '100%', alignItems: 'center' }}>
        <CardFace last4={card.last4} name={t.pick(card.holder.name)} />
      </View>
      <View style={wide ? { flex: 1 } : null}>
        <Strip>
          <Txt variant="strong">{card.label}</Txt>
          <Txt tone="muted">{t.cards.spent(spent, monthlyLimit)}</Txt>
        </Strip>
      </View>
    </View>
  ));
}

const words = () => ({
  close: t.act.close,
  search: t.act.search,
  nothing: t.field.noChoice,
});

/** Whose card, which month, which words. */
function Filters({
  cards,
  filter,
  onChange,
}: {
  cards: readonly Schema<'Card'>[];
  filter: Filter;
  onChange: (filter: Filter) => void;
}) {
  const { wide } = useScreen();
  const month = today().slice(0, 7);
  const months = Array.from({ length: 13 }, (_, back) => addMonths(month, -back));
  const cell = (child: ReactNode, key: string) => (
    <View key={key} style={{ flex: wide ? 1 : undefined }}>
      {child}
    </View>
  );
  return (
    <Strip>
      <View style={wide ? { flexDirection: 'row', alignItems: 'flex-end', gap: 12 } : { gap: 12 }}>
        {cell(
          <SelectField
            label={t.nav.people}
            value={filter.cardId ?? 'all'}
            options={[
              { value: 'all', label: t.cards.everybody },
              ...cards.map(({ card }) => ({
                value: card.id,
                label: t.pick(card.holder.name),
                note: card.last4,
              })),
            ]}
            placeholder={t.cards.everybody}
            words={words()}
            onChange={(cardId) => onChange({ ...filter, cardId: cardId === 'all' ? null : cardId })}
          />,
          'person',
        )}
        {cell(
          <SelectField
            label={t.budgets.month}
            value={filter.month ?? 'all'}
            options={[
              { value: 'all', label: t.cards.allMonths },
              ...months.map((value) => ({ value, label: t.month(value) })),
            ]}
            placeholder={t.cards.allMonths}
            words={words()}
            onChange={(value) => onChange({ ...filter, month: value === 'all' ? null : value })}
          />,
          'month',
        )}
        {cell(
          <SearchField
            label={t.cards.search}
            value={filter.search}
            onChange={(search) => onChange({ ...filter, search })}
            clear={t.act.clear}
          />,
          'search',
        )}
      </View>
    </Strip>
  );
}
