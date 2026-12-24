import { useState } from 'react';
import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import type { Schema } from '@/api/types';
import { useGet } from '@/api/useApi';
import {
  Badge,
  type BadgeTone,
  Button,
  Empty,
  Finding,
  Money,
  Page,
  Row,
  Rows,
  Section,
  Strip,
  Txt,
} from '@/design';
import { canBePaid, claimsOf } from '@/desk/batch';
import { link } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { Pager } from '@/parts/Pager';
import { Waiting } from '@/parts/Waiting';

import { MakePayment } from './MakePayment';

type Payable = Schema<'Payable'>;

export const tones: Record<Schema<'PaymentState'>, BadgeTone> = {
  ready: 'wait',
  paid: 'done',
  cancelled: 'plain',
};

const perPage = 30;

/** Approved claims that wait for their money, and below them the payments that were made so far. */
export function PaymentsScreen() {
  const ready = useGet('/payments/ready', {}, { live: 20_000 });
  const [page, setPage] = useState(1);
  const payments = useGet(
    '/payments',
    { query: { page, limit: perPage } },
    { live: 20_000, keep: true },
  );
  return (
    <Page head={{ title: t.payments.title }}>
      {ready.data ? <Ready people={ready.data.items} /> : <Waiting query={ready} kind="strip" />}
      <Section title={t.payments.soFar}>
        {!payments.data ? (
          <Waiting query={payments} />
        ) : !payments.data.items.length ? (
          <Empty icon="payment" title={t.payments.noneYet} />
        ) : (
          <Strip padded={false}>
            <Rows>
              {payments.data.items.map((one) => (
                <Row
                  key={one.id}
                  title={one.number}
                  subtitle={`${t.count.people(one.people)} · ${t.day(t.dayOf(one.createdAt))}`}
                  trailing={
                    <>
                      <Money amount={one.total.amount} currency="AED" />
                      <Badge
                        tone={tones[one.state]}
                        label={t.paymentState(one.state, one.paidOn)}
                      />
                    </>
                  }
                  {...link(`/payments/${one.id}`)}
                />
              ))}
            </Rows>
          </Strip>
        )}
        <Pager page={page} limit={perPage} total={payments.data?.total ?? 0} onPage={setPage} />
      </Section>
    </Page>
  );
}

function Ready({ people }: { people: readonly Payable[] }) {
  const online = useConnection((now) => now.online);
  const [making, setMaking] = useState(false);
  const paid = canBePaid(people);
  const claims = claimsOf(paid);
  const net = paid.reduce((sum, one) => sum + one.net.amount, 0);
  const without = people.filter((one) => one.problem === 'iban_missing');
  const own = people.some((one) => one.problem === 'own_claim');
  const shared = people.filter((one) => one.problem === 'demo_shared');
  return (
    <>
      {claims.length ? (
        <Strip>
          <View style={{ gap: 4 }}>
            <Txt variant="strong">{t.payments.ready}</Txt>
            <View style={{ flexDirection: 'row' }}>
              <Money variant="print-total" amount={net} currency="AED" />
            </View>
            <Txt tone="muted">{t.payments.readyLine(claims.length, paid.length)}</Txt>
          </View>
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            <Button
              icon="payment"
              label={t.payments.make}
              disabled={!online}
              {...(online ? null : { reason: t.page.needsNetwork })}
              onPress={() => setMaking(true)}
            />
          </View>
        </Strip>
      ) : (
        <Empty icon="payment" title={t.payments.empty} />
      )}
      {without.length || own || shared.length ? (
        <Strip>
          {without.map((one) => (
            <Finding
              key={one.person.id}
              severity="warn"
              word={t.severity.warn}
              title={t.payments.noIban(one.person.name)}
            />
          ))}
          {own ? (
            <Finding severity="inform" word={t.severity.inform} title={t.payments.ownClaim} />
          ) : null}
          {shared.length ? (
            <Finding
              severity="inform"
              word={t.severity.inform}
              title={
                shared.length > 3
                  ? t.count.people(shared.length)
                  : t.list(shared.map((one) => t.pick(one.person.name)))
              }
              text={t.payments.shared}
            />
          ) : null}
        </Strip>
      ) : null}
      <MakePayment open={making} people={paid} onClose={() => setMaking(false)} />
    </>
  );
}
