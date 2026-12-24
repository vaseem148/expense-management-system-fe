import { useState } from 'react';
import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import type { Schema } from '@/api/types';
import { useSend } from '@/api/useApi';
import {
  Badge,
  Button,
  Confirm,
  Field,
  Money,
  NoticeBar,
  Row,
  Rows,
  Sheet,
  Strip,
  Txt,
  useToast,
} from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { Waiting } from '@/parts/Waiting';

import { usePayment } from './useCards';
import { usePairing } from './usePairing';
import { billedOf, noteOf } from './words';

type Detail = Schema<'TransactionDetail'>;

/** One card payment: receipts that could belong to it, or the one it has, and what was private. */
export function PaymentSheet({
  id,
  everybody,
  onClose,
}: {
  id: string | null;
  everybody: boolean;
  onClose: () => void;
}) {
  const { answer, detail, candidates } = usePayment(id);
  const payment = detail?.transaction;
  return (
    <Sheet
      open={id !== null}
      title={payment?.merchant ?? t.cards.title}
      onClose={onClose}
      closeLabel={t.act.close}
    >
      {detail ? (
        <OnePayment
          key={detail.transaction.id}
          detail={{ ...detail, candidates: candidates ?? [] }}
          everybody={everybody}
          onClose={onClose}
        />
      ) : (
        <Waiting query={answer} rows={3} />
      )}
    </Sheet>
  );
}

function OnePayment({
  detail: { transaction: payment, candidates, actions },
  everybody,
  onClose,
}: {
  detail: Detail;
  everybody: boolean;
  onClose: () => void;
}) {
  const online = useConnection((now) => now.online);
  const { act } = usePairing();
  const change = useChange(onClose);
  const [asking, setAsking] = useState(false);
  const can = (action: Detail['actions'][number]) => actions.includes(action);
  const billed = billedOf(payment);
  const off = !online || change.busy;
  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row' }}>
          <Money
            variant="print-total"
            amount={payment.amount.amount}
            currency={payment.amount.currency}
          />
        </View>
        <Txt tone="muted">{noteOf(payment, everybody)}</Txt>
        {billed ? <Txt tone="muted">{billed}</Txt> : null}
        {payment.note ? <Txt>{t.quote(payment.note)}</Txt> : null}
      </View>
      {payment.demoShared ? (
        <NoticeBar icon="lock" text={t.problem({ code: 'demo_shared' })} />
      ) : null}
      {change.problem ? <NoticeBar kind="marker" text={t.problem(change.problem)} /> : null}

      {payment.match ? (
        <Strip padded={false}>
          <Row
            title={payment.match.expense.merchant}
            subtitle={t.day(payment.match.expense.spentOn)}
            trailing={
              <>
                <Money
                  amount={payment.match.expense.amount.amount}
                  currency={payment.match.expense.amount.currency}
                />
                <Badge
                  tone="ok"
                  icon="pin"
                  label={payment.match.how === 'by_itself' ? t.cards.byItself : t.cards.byPerson}
                />
              </>
            }
          />
        </Strip>
      ) : null}
      {can('unmatch') ? (
        <Button
          kind="quiet"
          label={t.cards.takeApart}
          busy={change.busy}
          disabled={off}
          onPress={() => void change.send(payment, 'unmatch', '')}
        />
      ) : null}

      {payment.state === 'open' && (can('match') || candidates.length > 0) ? (
        <View style={{ gap: 8 }}>
          <Txt variant="strong">{t.cards.candidates}</Txt>
          {candidates.length ? (
            <Rows>
              {candidates.map((one) => (
                <Row
                  key={one.expense.id}
                  title={one.expense.merchant}
                  subtitle={t.day(one.expense.spentOn)}
                  trailing={
                    <Money
                      amount={one.expense.amount.amount}
                      currency={one.expense.amount.currency}
                    />
                  }
                >
                  <Txt variant="small" tone="muted">
                    {one.reasons.map((reason) => t.matchReason(reason)).join(' · ')}
                  </Txt>
                  <View style={{ flexDirection: 'row' }}>
                    <Button
                      size="small"
                      icon="pin"
                      label={t.cards.pin}
                      disabled={off || !can('match')}
                      onPress={() => {
                        act('match', { payment, suggestion: one });
                        onClose();
                      }}
                    />
                  </View>
                </Row>
              ))}
            </Rows>
          ) : (
            <Txt tone="muted">{t.cards.noCandidates}</Txt>
          )}
        </View>
      ) : null}
      {payment.state === 'open' && !everybody ? (
        <Button
          icon="capture"
          kind="quiet"
          label={t.cards.addReceipt}
          onPress={() => {
            onClose();
            go('/capture?card=1');
          }}
        />
      ) : null}
      {can('private') ? (
        <Button
          kind="plain"
          label={t.cards.wasPrivate}
          disabled={off}
          onPress={() => setAsking(true)}
        />
      ) : null}
      {can('not_private') ? (
        <Button
          kind="quiet"
          label={t.cards.notPrivate}
          busy={change.busy}
          disabled={off}
          onPress={() => void change.send(payment, 'not_private', '')}
        />
      ) : null}
      <AskPrivate
        payment={payment}
        open={asking}
        busy={change.busy}
        onClose={() => setAsking(false)}
        onYes={(note) => {
          void change.send(payment, 'private', note).then((done) => done || setAsking(false));
        }}
      />
    </View>
  );
}

type Direct = 'unmatch' | 'private' | 'not_private';

/** What the server can take back is sent at once. */
function useChange(onDone: () => void) {
  const toast = useToast();
  const sending = useSend('post', '/cards/transactions/{id}/actions');
  const send = async (
    payment: { id: string; version: number },
    action: Direct,
    note: string,
  ): Promise<boolean> => {
    const answer = await sending.send({
      path: { id: payment.id },
      body: { action, expenseId: null, note, version: payment.version },
    });
    if (!answer) return false;
    const back = () => void send(answer.transaction, 'not_private', '');
    toast({
      text:
        action === 'unmatch'
          ? t.cards.takenApart
          : action === 'private'
            ? t.cards.markedPrivate
            : t.cards.notPrivate,
      ...(action === 'private' ? { action: { label: t.act.undo, onPress: back } } : null),
    });
    onDone();
    return true;
  };
  return { send, busy: sending.busy, problem: sending.problem };
}

/** Private money is kept back from the next payment, so the sum is said once more before. */
function AskPrivate({
  payment,
  open,
  busy,
  onClose,
  onYes,
}: {
  payment: Detail['transaction'];
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onYes: (note: string) => void;
}) {
  const [note, setNote] = useState('');
  return (
    <Confirm
      open={open}
      title={t.cards.wasPrivate}
      text={t.cards.privateText(payment.billed, payment.merchant)}
      action={t.cards.wasPrivate}
      keep={t.act.cancel}
      busy={busy}
      onAction={() => onYes(note.trim())}
      onClose={onClose}
    >
      <Field label={t.cards.note} value={note} onChangeText={setNote} rows={2} maxLength={300} />
    </Confirm>
  );
}
