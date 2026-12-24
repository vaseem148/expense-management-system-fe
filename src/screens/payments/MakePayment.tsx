import { useState } from 'react';
import { View } from 'react-native';

import type { Schema } from '@/api/types';
import { useSend } from '@/api/useApi';
import { Button, Check, Money, NoticeBar, Sheet, StripLine, Txt, useToast } from '@/design';
import { claimsOf, sumOf } from '@/desk/batch';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';

/** Which claims go into the payment: all of them, unless somebody takes one out. */
export function MakePayment({
  open,
  people,
  onClose,
}: {
  open: boolean;
  people: readonly Schema<'Payable'>[];
  onClose: () => void;
}) {
  const toast = useToast();
  const making = useSend('post', '/payments');
  // What was taken out is kept, not what is in: a claim that arrives while the sheet is open belongs to it.
  const [out, setOut] = useState<ReadonlySet<string>>(new Set());
  const chosen = claimsOf(people).filter((id) => !out.has(id));
  const sum = sumOf(people, new Set(chosen));
  const set = (id: string, on: boolean) => {
    const next = new Set(out);
    if (on) next.delete(id);
    else next.add(id);
    setOut(next);
  };
  const make = async () => {
    const payment = await making.send({ body: { claimIds: chosen } });
    if (!payment) return;
    const inIt = payment.lines.reduce((count, line) => count + line.claims.length, 0);
    toast({
      text: inIt < chosen.length ? t.payments.leftOut(chosen.length - inIt) : t.payments.created,
    });
    onClose();
    go(`/payments/${payment.id}`);
  };
  return (
    <Sheet
      open={open}
      title={t.payments.which}
      onClose={onClose}
      closeLabel={t.act.close}
      foot={
        <View style={{ flex: 1, gap: 12 }}>
          <StripLine
            label={t.payments.readyLine(sum.claims, sum.persons)}
            amount={sum.net}
            strong
          />
          <Button
            label={t.payments.create}
            busy={making.busy}
            disabled={!chosen.length}
            onPress={() => void make()}
          />
        </View>
      }
    >
      <View style={{ gap: 20 }}>
        {making.problem ? <NoticeBar kind="marker" text={t.problem(making.problem)} /> : null}
        {people.map((one) => (
          <View key={one.person.id} style={{ gap: 8 }}>
            <Txt variant="strong">{t.pick(one.person.name)}</Txt>
            {one.claims.map(({ claim, payable }) => (
              <Check
                key={claim.id}
                label={`${claim.title}, ${t.money(payable)}`}
                value={!out.has(claim.id)}
                onChange={(on) => set(claim.id, on)}
              >
                <View
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <Txt style={{ flexShrink: 1 }} lines={2}>
                    {claim.title}
                  </Txt>
                  <Money amount={payable.amount} currency="AED" bare />
                </View>
              </Check>
            ))}
            {one.deducted.amount > 0 ? (
              <Txt variant="small" tone="muted">
                {`${t.money(one.deducted)} ${t.payment.keptBack}`}
              </Txt>
            ) : null}
          </View>
        ))}
      </View>
    </Sheet>
  );
}
