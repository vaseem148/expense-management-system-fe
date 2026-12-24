import { useState } from 'react';
import { View } from 'react-native';

import type { Schema } from '@/api/types';
import { useGet, useSend } from '@/api/useApi';
import {
  Badge,
  Button,
  Confirm,
  Empty,
  Field,
  Money,
  Row,
  Rows,
  Section,
  Strip,
  Txt,
  useToast,
} from '@/design';
import { t } from '@/i18n/texts';
import { Waiting } from '@/parts/Waiting';

type Repayment = Schema<'Repayment'>;

/** What was spent for private things with a company card, and how much of it is still owed. */
export function Private({
  everybody,
  onOpen,
}: {
  everybody: boolean;
  onOpen: (transactionId: string) => void;
}) {
  const list = useGet('/repayments', { query: { limit: 100 } }, { live: 20_000 });
  const [waiving, setWaiving] = useState<Repayment | null>(null);
  const settle = useSettle();
  if (!list.data) return <Waiting query={list} />;
  const { items, open } = list.data;
  if (!items.length) return <Empty icon="card" title={t.cards.nonePrivate} />;
  const owed = items.filter((one) => one.state === 'open');
  const settled = items.filter((one) => one.state !== 'open');
  const settling = (one: Repayment) => everybody && one.state === 'open' && !one.demoShared;
  const rows = (list: readonly Repayment[]) => (
    <Strip padded={false}>
      <Rows>
        {list.map((one) => (
          <Row
            key={one.id}
            title={one.merchant}
            subtitle={[
              t.day(one.happenedOn),
              ...(everybody ? [t.pick(one.person.name)] : []),
              ...(one.note ? [t.quote(one.note)] : []),
            ].join(' · ')}
            trailing={
              <>
                <Money amount={one.amount.amount} currency={one.amount.currency} />
                <Badge
                  tone={one.state === 'open' ? 'marker' : 'ok'}
                  label={t.repaymentState[one.state]}
                />
              </>
            }
            {...(one.state === 'open' && !settling(one)
              ? { onPress: () => onOpen(one.transactionId) }
              : null)}
          >
            {settling(one) ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <Button
                  size="small"
                  kind="quiet"
                  label={t.cards.transferred}
                  busy={settle.busy === one.id}
                  onPress={() => void settle.act(one, 'transferred', '')}
                />
                <Button
                  size="small"
                  kind="plain"
                  label={t.cards.waive}
                  onPress={() => setWaiving(one)}
                />
              </View>
            ) : null}
          </Row>
        ))}
      </Rows>
    </Strip>
  );
  return (
    <>
      {owed.length ? <Section title={t.cards.owed(open)}>{rows(owed)}</Section> : null}
      {settled.length ? <Section title={t.cards.settled}>{rows(settled)}</Section> : null}
      <Waive
        key={waiving?.id ?? 'none'}
        one={waiving}
        busy={settle.busy !== null}
        problem={settle.problem}
        onClose={() => setWaiving(null)}
        onWaive={async (note) => {
          if (waiving && (await settle.act(waiving, 'waived', note))) setWaiving(null);
        }}
      />
    </>
  );
}

function useSettle() {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const send = useSend('post', '/repayments/{id}/settle');
  const act = async (one: Repayment, how: 'transferred' | 'waived', note: string) => {
    setBusy(one.id);
    const answer = await send.send({
      path: { id: one.id },
      body: { how, note, version: one.version },
    });
    setBusy(null);
    if (answer) toast({ text: t.repaymentState[answer.state] });
    return answer !== null;
  };
  return { act, busy, problem: send.problem };
}

/** Letting it go costs the company money, so it needs a reason. */
function Waive({
  one,
  busy,
  problem,
  onClose,
  onWaive,
}: {
  one: Repayment | null;
  busy: boolean;
  problem: ReturnType<typeof useSettle>['problem'];
  onClose: () => void;
  onWaive: (note: string) => void;
}) {
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const enough = note.trim().length >= 3;
  return (
    <Confirm
      open={one !== null}
      title={t.cards.waiveWhy}
      action={t.cards.waive}
      keep={t.act.cancel}
      busy={busy}
      onAction={() => (enough ? onWaive(note.trim()) : setTried(true))}
      onClose={onClose}
    >
      <View style={{ gap: 12 }}>
        <Field
          label={t.cards.note}
          value={note}
          onChangeText={setNote}
          rows={2}
          maxLength={300}
          error={problem ? t.problem(problem) : tried && !enough ? t.approval.oneSentence : null}
        />
        {one ? <Txt tone="muted">{`${one.merchant}, ${t.money(one.open)}`}</Txt> : null}
      </View>
    </Confirm>
  );
}
