import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import { Button, Empty, Pair, Rows, Section, Strip, useScreen } from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { Waiting } from '@/parts/Waiting';

import { PaymentRow } from './PaymentRow';
import { type Filter, useOpenPayments } from './useCards';
import { type Pinned, usePairing } from './usePairing';
import { noteOf } from './words';

/** Suggestions one after the other, then the payments for which nothing was found. For the phone, and for the own card. */
export function ToDo({
  everybody,
  filter,
  onOpen,
}: {
  everybody: boolean;
  filter: Filter;
  onOpen: (id: string) => void;
}) {
  const { wide } = useScreen();
  const { list, suggested, alone } = useOpenPayments(everybody, filter);
  const { sliding, act } = usePairing();
  if (!list.data) return <Waiting query={list} />;
  // The pair that is just being pinned stays until the two have slid over each other.
  const pairs: Pinned[] = [
    ...(sliding ? [sliding] : []),
    ...suggested
      .filter((payment) => payment.id !== sliding?.payment.id)
      .map((payment) => ({ payment, suggestion: payment.suggestion! })),
  ];
  if (!pairs.length && !alone.length) return <Empty icon="check-all" title={t.cards.empty} />;
  return (
    <>
      {pairs.length ? (
        <Section title={t.cards.suggestions} count={suggested.length}>
          <View
            role="list"
            style={wide ? { flexDirection: 'row', flexWrap: 'wrap', gap: 24 } : { gap: 20 }}
          >
            {pairs.map((pair) => (
              <View role="listitem" key={pair.payment.id} style={wide ? { width: 440 } : null}>
                <Suggested
                  pair={pair}
                  everybody={everybody}
                  pinned={pair === sliding}
                  onAct={act}
                  onOpen={onOpen}
                />
              </View>
            ))}
          </View>
        </Section>
      ) : null}
      {alone.length ? (
        <Section title={t.cards.noReceipt} count={alone.length}>
          <Strip padded={false}>
            <Rows>
              {alone.map((payment) => (
                <PaymentRow
                  key={payment.id}
                  payment={payment}
                  everybody={everybody}
                  // The own card has its two buttons in the row, so the row itself is none.
                  {...(everybody ? { onPress: () => onOpen(payment.id) } : null)}
                >
                  {everybody ? null : (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                      <Button
                        size="small"
                        kind="quiet"
                        icon="capture"
                        label={t.cards.addReceipt}
                        onPress={() => go('/capture?card=1')}
                      />
                      <Button
                        size="small"
                        kind="plain"
                        label={t.cards.wasPrivate}
                        onPress={() => onOpen(payment.id)}
                      />
                    </View>
                  )}
                </PaymentRow>
              ))}
            </Rows>
          </Strip>
        </Section>
      ) : null}
    </>
  );
}

function Suggested({
  pair,
  everybody,
  pinned,
  onAct,
  onOpen,
}: {
  pair: Pinned;
  everybody: boolean;
  pinned: boolean;
  onAct: ReturnType<typeof usePairing>['act'];
  onOpen: (id: string) => void;
}) {
  const online = useConnection((now) => now.online);
  const { payment } = pair;
  const { expense, reasons } = pair.suggestion;
  const off = pinned || !online || payment.demoShared;
  return (
    <Pair
      card={{
        last4: payment.card.last4,
        text: payment.merchant,
        note: noteOf(payment, everybody),
        amount: payment.amount.amount,
        currency: payment.amount.currency,
      }}
      receipt={{
        shop: expense.merchant,
        note: t.day(expense.spentOn),
        amount: expense.amount.amount,
        currency: expense.amount.currency,
      }}
      reasons={reasons.map((reason) => t.matchReason(reason))}
      pinned={pinned}
      actions={
        pinned ? null : (
          <>
            <Button
              size="small"
              icon="pin"
              label={t.cards.pin}
              disabled={off}
              onPress={() => onAct('match', pair)}
            />
            <Button
              size="small"
              kind="quiet"
              label={t.cards.notThis}
              disabled={off}
              onPress={() => onAct('refuse', pair)}
            />
            <Button
              size="small"
              kind="plain"
              label={t.cards.otherReceipt}
              onPress={() => onOpen(payment.id)}
            />
          </>
        )
      }
    />
  );
}
