import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useConnection } from '@/api/connection';
import type { Money as Sum } from '@/api/types';
import {
  ActionBar,
  Badge,
  Button,
  CardFace,
  Empty,
  Key,
  Money,
  Pair,
  Perforation,
  Section,
  Strip,
  Txt,
} from '@/design';
import {
  bestFirst,
  choose,
  type Chosen,
  move,
  paymentsFor,
  scoresOf,
  stillThere,
} from '@/desk/pairing';
import { useKeys } from '@/frame/keys';
import { t } from '@/i18n/texts';
import { Waiting } from '@/parts/Waiting';

import {
  type Filter,
  type Transaction,
  useLooseReceipts,
  useOpenPayments,
  usePayment,
} from './useCards';
import { type Suggestion, usePairing } from './usePairing';
import { billedOf, noteOf } from './words';

/**
 * The matching page of the finance team: payments of the bank at the start, receipts without a payment at the end. What is
 * chosen on one side brings its best partners to the top of the other. Arrow keys move, Enter pins, Backspace says no.
 */
export function Board({
  filter,
  holderId,
  onOpen,
}: {
  filter: Filter;
  holderId: string | null;
  onOpen: (paymentId: string) => void;
}) {
  const online = useConnection((now) => now.online);
  const { list, suggested, alone } = useOpenPayments(true, filter);
  const loose = useLooseReceipts(filter, holderId);
  const { sliding, act } = usePairing();
  // Null until somebody chooses: then the first payment is shown with its receipts, but the keyboard stays where it is.
  const [chosen, setAt] = useState<Chosen | null>(null);

  const open = [...suggested, ...alone];
  const wish: Chosen = chosen ?? {
    side: 'payments',
    payment: open[0]?.id ?? null,
    receipt: null,
  };
  const payment = open.find((one) => one.id === wish.payment) ?? null;
  const { candidates: known } = usePayment(payment?.id ?? null);
  // Until the answer is here, the suggestion that came with the list is the only candidate.
  const candidates: readonly Suggestion[] =
    known ?? (payment?.suggestion ? [payment.suggestion] : []);
  // The filter may hide a receipt that fits: it stands in the list all the same.
  const hidden = candidates
    .map((one) => one.expense)
    .filter((one) => !loose.receipts.some((other) => other.id === one.id));
  const fits = scoresOf(candidates);
  const receipts = bestFirst([...hidden, ...loose.receipts], (one) => one.id, fits);

  const at = stillThere(wish, {
    payments: open.map((one) => one.id),
    receipts: receipts.map((one) => one.id),
  });
  const wants =
    at.receipt && !at.payment ? paymentsFor(at.receipt, open) : new Map<string, number>();
  const payments = bestFirst(open, (one) => one.id, wants);

  // One side is enough: the other one is then the best partner.
  const first = payment ?? payments.find((one) => wants.has(one.id)) ?? null;
  const partner = at.payment
    ? (candidates.find((one) => one.expense.id === at.receipt) ??
      (at.receipt === null ? candidates[0] : undefined))
    : first?.suggestion;
  const byHand = receipts.find((one) => one.id === at.receipt);
  const suggestion: Suggestion | null =
    partner ?? (first && byHand ? { expense: byHand, score: 0, reasons: [] } : null);
  const ready = first !== null && suggestion !== null && online && !first.demoShared;

  const decide = (action: 'match' | 'refuse') => {
    if (!ready) return;
    act(action, { payment: first, suggestion });
    // The keyboard stays where it was: the next payment is chosen, without a receipt.
    const next = payments[payments.indexOf(first) + 1] ?? payments[payments.indexOf(first) - 1];
    setAt({
      side: 'payments',
      payment: action === 'match' ? (next?.id ?? null) : first.id,
      receipt: null,
    });
  };
  const columns = {
    payments: payments.map((one) => one.id),
    receipts: receipts.map((one) => one.id),
  };
  const go = (key: Parameters<typeof move>[2]) => setAt(move(at, columns, key));
  useKeys(
    {
      ArrowDown: () => go('down'),
      ArrowUp: () => go('up'),
      ArrowLeft: () => go('other'),
      ArrowRight: () => go('other'),
      Escape: () => go('clear'),
      Enter: () => decide('match'),
      Backspace: () => decide('refuse'),
    },
    open.length > 0,
  );

  if (!list.data || !loose.list.data)
    return <Waiting query={list.data ? loose.list : list} rows={6} />;
  if (!open.length && !sliding) return <Empty icon="check-all" title={t.cards.empty} />;
  const receiptAt = at.receipt ?? null;
  return (
    <View style={{ flex: 1, minHeight: 0, gap: 16, marginBottom: -24 }}>
      <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', gap: 24 }}>
        <Column
          title={t.cards.payments}
          // Only the newest hundred are here; the head counts the others too.
          count={open.length + list.data.total - list.data.items.length}
          onEnter={() => decide('match')}
        >
          {payments.map((one, index) => (
            <Choice
              key={one.id}
              last={index === payments.length - 1}
              title={one.merchant}
              note={noteOf(one, true)}
              extra={billedOf(one)}
              sum={one.amount}
              leading={<CardFace small last4={one.card.last4} name="" />}
              score={wants.get(one.id) ?? null}
              chosen={at.payment === one.id}
              here={chosen !== null && at.side === 'payments' && at.payment === one.id}
              reachable={(at.payment ?? payments[0]?.id) === one.id}
              onPress={() => setAt(choose({ ...at, receipt: null }, 'payments', one.id))}
            />
          ))}
        </Column>
        <Column title={t.cards.receipts} count={receipts.length} onEnter={() => decide('match')}>
          {receipts.map((one, index) => (
            <Choice
              key={one.id}
              last={index === receipts.length - 1}
              title={one.merchant}
              note={[t.day(one.spentOn), t.pick(one.owner.name)].join(' · ')}
              sum={one.amount}
              score={fits.get(one.id) ?? null}
              chosen={
                receiptAt === one.id || (receiptAt === null && suggestion?.expense.id === one.id)
              }
              here={chosen !== null && at.side === 'receipts' && receiptAt === one.id}
              reachable={(receiptAt ?? receipts[0]?.id) === one.id}
              onPress={() => setAt(choose(at, 'receipts', one.id))}
            />
          ))}
          {receipts.length ? null : (
            <View style={{ padding: 20 }}>
              <Txt tone="muted">{t.cards.noCandidates}</Txt>
            </View>
          )}
        </Column>
        {sliding ? (
          <View
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              start: 0,
              end: 0,
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <View style={{ width: 440 }}>
              <Pair
                pinned
                card={{
                  last4: sliding.payment.card.last4,
                  text: sliding.payment.merchant,
                  note: noteOf(sliding.payment, true),
                  amount: sliding.payment.amount.amount,
                  currency: sliding.payment.amount.currency,
                }}
                receipt={{
                  shop: sliding.suggestion.expense.merchant,
                  note: t.day(sliding.suggestion.expense.spentOn),
                  amount: sliding.suggestion.expense.amount.amount,
                  currency: sliding.suggestion.expense.amount.currency,
                }}
                reasons={sliding.suggestion.reasons.map((reason) => t.matchReason(reason))}
              />
            </View>
          </View>
        ) : null}
      </View>
      <ActionBar>
        <View style={{ flex: 1, minWidth: 0, alignSelf: 'center' }}>
          <Together payment={first} suggestion={suggestion} />
        </View>
        <Button
          kind="machine-quiet"
          label={t.cards.wasPrivate}
          disabled={!first}
          onPress={() => first && onOpen(first.id)}
        />
        <Button
          kind="machine-quiet"
          label={t.cards.notThis}
          kbd="⌫"
          disabled={!ready}
          onPress={() => decide('refuse')}
        />
        <Button
          kind="machine"
          icon="pin"
          label={t.cards.pin}
          kbd="↵"
          disabled={!ready}
          {...(online ? null : { reason: t.page.needsNetwork })}
          onPress={() => decide('match')}
        />
      </ActionBar>
    </View>
  );
}

/** What the keys would do right now, in words. */
function Together({
  payment,
  suggestion,
}: {
  payment: Transaction | null;
  suggestion: Suggestion | null;
}) {
  if (payment)
    return (
      <Txt variant="small" tone="on-machine" lines={2} aria-live="polite">
        {payment.demoShared
          ? t.problem({ code: 'demo_shared' })
          : suggestion
            ? [
                `${payment.merchant} + ${suggestion.expense.merchant}`,
                ...suggestion.reasons.map((reason) => t.matchReason(reason)),
              ].join(' · ')
            : t.cards.noCandidates}
      </Txt>
    );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {['↑', '↓', '←', '→'].map((key) => (
        <Key key={key} label={key} tone="on-machine" />
      ))}
      <Txt variant="small" tone="on-machine">
        {t.keys.move}
      </Txt>
    </View>
  );
}

function Column({
  title,
  count,
  onEnter,
  children,
}: {
  title: string;
  count: number;
  onEnter: () => void;
  children: ReactNode;
}) {
  // A role of the browser that React Native does not know. Enter is caught before it reaches the row, which would keep it.
  const listbox = {
    // A list without anything to choose is no list to a screen reader.
    role: count > 0 ? 'listbox' : 'group',
    onKeyDownCapture: (event: KeyboardEvent) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      event.stopPropagation();
      onEnter();
    },
  };
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
      <Section title={title} count={count} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        <Strip padded={false}>
          <View {...(listbox as object)} aria-label={title}>
            {children}
          </View>
        </Strip>
      </ScrollView>
    </View>
  );
}

function Choice({
  last,
  title,
  note,
  extra,
  sum,
  leading,
  score,
  chosen,
  here,
  reachable,
  onPress,
}: {
  last: boolean;
  title: string;
  note: string;
  extra?: string | null;
  sum: Sum;
  leading?: ReactNode;
  /** How well it fits to what is chosen on the other side. */
  score: number | null;
  chosen: boolean;
  /** Has the keyboard. */
  here: boolean;
  /** The one row of the list that the Tab key reaches. */
  reachable: boolean;
  onPress: () => void;
}) {
  const row = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (here) row.current?.focus();
  }, [here]);
  return (
    <>
      <Pressable
        ref={row}
        role="option"
        aria-selected={chosen}
        tabIndex={reachable ? 0 : -1}
        onPress={onPress}
        className={chosen ? 'bg-sunken' : 'web:hover:bg-sunken'}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          padding: 14,
          minHeight: 64,
          // Inside the row: the list cuts off what stands over its edge.
          outlineOffset: -4,
        }}
      >
        {chosen ? (
          <View
            aria-hidden
            className="bg-ink"
            style={{ position: 'absolute', top: 0, bottom: 0, start: 0, width: 4 }}
          />
        ) : null}
        {leading}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="strong" lines={1}>
            {title}
          </Txt>
          <Txt variant="small" tone="muted" lines={1}>
            {note}
          </Txt>
          {extra ? (
            <Txt variant="small" tone="muted" lines={1}>
              {extra}
            </Txt>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Money amount={sum.amount} currency={sum.currency} />
          {score === null ? null : <Badge tone="marker" label={t.cards.fits(score)} />}
        </View>
      </Pressable>
      {last ? null : <Perforation />}
    </>
  );
}
