import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import type { Schema } from '@/api/types';
import { useGet, useSend } from '@/api/useApi';
import {
  ActionBar,
  Avatar,
  Badge,
  Button,
  Confirm,
  DateField,
  Field,
  Money,
  Page,
  Row,
  Rows,
  Stamp,
  Strip,
  StripLine,
  Txt,
  useScreen,
  useToast,
} from '@/design';
import { dayInDubai } from '@/desk/batch';
import { backTo } from '@/frame/paths';
import { today } from '@/i18n/format';
import { t } from '@/i18n/texts';
import { Download } from '@/parts/Download';
import { Waiting } from '@/parts/Waiting';

import { tones } from './PaymentsScreen';

type Payment = Schema<'Payment'>;

export function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PaymentPage id={id} />;
}

/** One payment: a line for every person, the file for the bank, and the word that the bank has paid. */
export function PaymentPage({ id }: { id: string }) {
  const { wide } = useScreen();
  const answer = useGet('/payments/{id}', { path: { id } }, { live: 15_000 });
  const payment = answer.data;
  return (
    <Page
      head={{
        title: payment?.number ?? t.payment.title,
        ...(payment
          ? { subtitle: t.payment.madeBy(payment.createdBy.name, payment.createdAt) }
          : null),
        back: { label: t.act.backTo(t.payments.title), onPress: () => backTo('/payments') },
      }}
      {...(payment && (wide ? payment.state !== 'cancelled' : payment.actions.includes('paid'))
        ? { actions: <Actions payment={payment} place="bar" /> }
        : null)}
    >
      {payment ? <Lines payment={payment} /> : <Waiting query={answer} kind="strip" />}
      {/* The bar of the phone has room for one button; the others stand on the page. */}
      {payment && !wide && payment.state !== 'cancelled' ? (
        <Actions payment={payment} place="page" />
      ) : null}
    </Page>
  );
}

function Lines({ payment }: { payment: Payment }) {
  const { wide } = useScreen();
  // The same edge as the rows between them.
  const inset = wide ? 24 : 16;
  return (
    <Strip padded={false}>
      <View
        style={{
          paddingHorizontal: inset,
          paddingTop: 18,
          paddingBottom: 6,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <Txt variant="strong">{t.count.people(payment.lines.length)}</Txt>
        <Badge tone={tones[payment.state]} label={t.paymentState(payment.state, payment.paidOn)} />
      </View>
      {payment.cancelReason ? (
        <View style={{ paddingHorizontal: inset, paddingBottom: 8 }}>
          <Txt tone="muted">{t.quote(payment.cancelReason)}</Txt>
        </View>
      ) : null}
      <Rows>
        {payment.lines.map((line) => (
          <Row
            key={line.person.id}
            leading={<Avatar name={t.pick(line.person.name)} />}
            title={t.pick(line.person.name)}
            subtitle={[
              t.payment.iban(line.ibanEnd),
              ...(wide
                ? line.claims.map((claim) => claim.number ?? claim.title)
                : [t.count.claims(line.claims.length)]),
            ].join(' · ')}
            trailing={<Money amount={line.net.amount} currency="AED" />}
          >
            {line.deducted.amount > 0 ? (
              <Txt variant="small" tone="muted">
                {`${t.money(line.deducted)} ${t.payment.keptBack}`}
              </Txt>
            ) : null}
          </Row>
        ))}
      </Rows>
      <View style={{ paddingHorizontal: inset, paddingVertical: 18 }}>
        <StripLine strong label={t.payment.total} amount={payment.total.amount} />
      </View>
      {payment.state === 'paid' ? (
        <View style={{ position: 'absolute', end: 22, bottom: 54, pointerEvents: 'none' }}>
          <Stamp label={t.stamp.paid} />
        </View>
      ) : null}
    </Strip>
  );
}

function Actions({ payment, place }: { payment: Payment; place: 'bar' | 'page' }) {
  const { wide } = useScreen();
  const online = useConnection((now) => now.online);
  const toast = useToast();
  const sending = useSend('post', '/payments/{id}/actions');
  const [asking, setAsking] = useState<'paid' | 'cancel' | null>(null);
  const [day, setDay] = useState<string | null>(today());
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const can = (action: 'paid' | 'cancel') => payment.actions.includes(action);
  // The bank cannot have paid before there was a payment, and not tomorrow either.
  const first = dayInDubai(payment.createdAt);
  const badDay = day === null || day < first || day > today();
  const enough = reason.trim().length >= 3;

  const send = async (action: 'paid' | 'cancel') => {
    setTried(true);
    if (action === 'paid' ? badDay : !enough) return;
    const answer = await sending.send({
      path: { id: payment.id },
      body: {
        action,
        paidOn: action === 'paid' ? day : null,
        reason: action === 'cancel' ? reason.trim() : '',
        version: payment.version,
      },
    });
    if (!answer) return;
    setAsking(null);
    toast({ text: action === 'paid' ? t.payment.paid : t.payment.cancelled });
  };
  const ask = (action: 'paid' | 'cancel') => {
    setTried(false);
    sending.clear();
    setAsking(action);
  };
  const problem = sending.problem ? t.problem(sending.problem) : null;
  const others = (
    <>
      <Download
        kind={place === 'bar' ? 'machine-quiet' : 'quiet'}
        label={t.payment.bankFile}
        path={`/payments/${payment.id}/csv`}
        name={`${payment.number}.csv`}
      />
      {can('cancel') ? (
        <Button
          kind={place === 'bar' ? 'machine-quiet' : 'plain'}
          label={t.payment.cancel}
          disabled={!online}
          onPress={() => ask('cancel')}
        />
      ) : null}
    </>
  );
  const paid = (
    <>
      {can('paid') ? (
        <Button
          kind="machine"
          grow={!wide}
          icon="check"
          label={t.payment.markPaid}
          disabled={!online}
          onPress={() => ask('paid')}
        />
      ) : null}
    </>
  );
  const questions = (
    <>
      <Confirm
        open={asking === 'paid'}
        title={t.payment.markPaid}
        text={t.payment.markPaidText(payment.lines.length, day ?? today())}
        action={t.payment.markPaid}
        keep={t.act.cancel}
        busy={sending.busy}
        onAction={() => void send('paid')}
        onClose={() => setAsking(null)}
      >
        <DateField
          label={t.payment.paidOn}
          day={day}
          onChange={setDay}
          today={today()}
          last={today()}
          words={{
            today: t.dates.today,
            yesterday: t.dates.yesterday,
            open: t.dates.pick,
            close: t.act.close,
            before: t.dates.previousMonth,
            after: t.dates.nextMonth,
            invalid: t.dates.notADay,
          }}
          error={problem ?? (tried && badDay ? t.dates.notADay : null)}
        />
      </Confirm>
      <Confirm
        open={asking === 'cancel'}
        danger
        title={t.payment.cancel}
        text={t.payment.cancelText}
        action={t.payment.cancel}
        keep={t.payment.keep}
        busy={sending.busy}
        onAction={() => void send('cancel')}
        onClose={() => setAsking(null)}
      >
        <Field
          label={t.payment.cancelWhy}
          value={reason}
          onChangeText={setReason}
          rows={2}
          maxLength={300}
          error={problem ?? (tried && !enough ? t.approval.oneSentence : null)}
        />
      </Confirm>
    </>
  );
  if (place === 'page')
    return (
      <View style={{ gap: 10 }}>
        {others}
        {questions}
      </View>
    );
  return (
    <ActionBar>
      {wide ? others : null}
      {paid}
      {questions}
    </ActionBar>
  );
}
