import { useState } from 'react';
import { View } from 'react-native';

import { useMe } from '@/api/session';
import type { Claim, Expense } from '@/api/types';
import { useGet, useSend } from '@/api/useApi';
import {
  ActionBar,
  Button,
  Confirm,
  Empty,
  Field,
  Finding,
  IconButton,
  Section,
  Stamp,
  Strip,
  Txt,
  useScreen,
  useToast,
} from '@/design';
import { daysOf } from '@/desk/inbox';
import { go } from '@/frame/paths';
import { NoThing, Thing } from '@/frame/Thing';
import { t } from '@/i18n/texts';
import { ClaimBadge } from '@/parts/ClaimBadge';
import { ClaimFindings } from '@/parts/ClaimFindings';
import { ClaimRoll } from '@/parts/ClaimRoll';
import { ClaimWay } from '@/parts/ClaimWay';
import { type Odd, oddOf } from '@/parts/odd';
import { ReceiptViewer } from '@/parts/ReceiptViewer';
import { Talk } from '@/parts/Talk';

import { AddExpensesSheet } from './AddExpensesSheet';
import { NameSheet } from './NameSheet';
import { asClaim, useSubmit } from './useSubmit';
import { WhySheet } from './WhySheet';

const home = { path: '/claims', name: t.nav.claims };

/** One claim of mine from the first receipt to the money: what is in it, what stands in its way, whose turn it is. */
export function ClaimPanel({ id }: { id: string }) {
  const claim = useGet('/claims/{id}', { path: { id } }, { live: true });
  if (!claim.data || claim.error?.code === 'not_found')
    return <NoThing query={claim} title={t.claim.title} gone={t.claim.gone} home={home} />;
  return <Shown claim={claim.data} />;
}

/** Why it cannot be sent yet, in one sentence that says what to do; null when it can. */
export function whyNotYet(claim: Pick<Claim, 'expenses'>): string | null {
  const stops = oddOf(claim).filter(({ finding }) => finding.severity === 'stop');
  const shop = (expense: Expense) => expense.merchant || t.expenses.noShop;
  if (stops.length === 1 && stops[0]!.finding.code === 'incomplete')
    return t.claim.fillInFirst(shop(stops[0]!.expense));
  if (stops.length > 0) return t.claim.stopped(stops.length);
  const unsaid = claim.expenses.find(
    ({ findings, justification }) =>
      !justification.trim() && findings.some(({ severity }) => severity === 'warn'),
  );
  return unsaid ? t.claim.sayWhyFirst(shop(unsaid)) : null;
}

type Open = 'name' | 'expenses' | 'delete' | null;

function Shown({ claim }: { claim: Claim }) {
  const { wide } = useScreen();
  const me = useMe();
  const toast = useToast();
  const { id, title, state, version, expenses } = claim;
  const [piece, setPiece] = useState<string | null>(null);
  const [large, setLarge] = useState<number | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const [why, setWhy] = useState<Expense | null>(null);
  const [answer, setAnswer] = useState('');
  const act = useSubmit();
  const save = useSend('put', '/claims/{id}', { keepAs: asClaim });
  const copy = useSend('post', '/claims', { keepAs: asClaim });
  const remove = useSend('delete', '/claims/{id}', {
    done: () => {
      toast({ text: t.claim.deleted });
      go('/claims', 'replace');
    },
  });
  const path = { id };
  const may = (action: Claim['actions'][number]) => claim.actions.includes(action);
  const edits = may('edit');
  const mine = claim.owner.id === me.person.id;
  const last = (kind: string) => claim.history.findLast((entry) => entry.kind === kind);
  const question = state === 'changes_requested' ? last('changes_requested') : undefined;
  const refusal = state === 'rejected' ? last('rejected') : undefined;
  const odd = oddOf(claim).filter(({ finding }) => finding.severity !== 'inform');
  const days = daysOf(expenses);
  const line = t.claims.line(expenses.length, days ? t.range(...days) : '');

  const submit = async () => {
    if (await act.submit(claim, answer)) setAnswer('');
  };
  const put = (ids: string[], of: Pick<Claim, 'title' | 'version'> = claim) =>
    save.send({ path, body: { title: of.title, expenseIds: ids, version: of.version } });
  async function takeOut(expense: Expense) {
    const before = expenses.map((one) => one.id);
    const next = await put(before.filter((one) => one !== expense.id));
    if (!next) return;
    setPiece(null);
    toast({
      text: t.capture.saved,
      action: { label: t.act.undo, onPress: () => void put(before, next) },
    });
  }
  const toExpense = (expenseId: string) => go(`/expenses/${expenseId}`);
  /** The button of a finding does what the finding asks for, or goes where it can be done. */
  function actionOf({ expense, finding }: Odd) {
    const label = t.findingButton(finding);
    if (!edits || !label) return undefined;
    const { code, details } = finding;
    if (code === 'category_blocked') return { label, onPress: () => void takeOut(expense) };
    if (code === 'duplicate_receipt')
      return { label, onPress: () => toExpense(details.other?.expenseId ?? expense.id) };
    if (code === 'paid_by_card') return { label, onPress: () => go('/cards') };
    if (code === 'receipt_missing' || code === 'incomplete')
      return { label, onPress: () => toExpense(expense.id) };
    return expense.justification ? undefined : { label, onPress: () => setWhy(expense) };
  }

  const reason = whyNotYet(claim);
  const problem = act.problem ?? save.problem ?? copy.problem;
  const note = problem ? (
    <Txt variant="small" tone="on-machine" align="center">
      {t.problem(problem)}
    </Txt>
  ) : null;
  const free = expenses.filter((expense) => expense.editable);
  const machine = may('submit') ? (
    <ActionBar note={note}>
      <Button
        kind="machine"
        grow
        icon="send"
        label={state === 'changes_requested' ? t.claim.submitAgain : t.claim.submit(claim.total)}
        busy={act.busy}
        disabled={expenses.length === 0 || reason !== null}
        {...(expenses.length > 0 && reason ? { reason } : null)}
        onPress={() => void submit()}
      />
    </ActionBar>
  ) : may('withdraw') ? (
    <ActionBar note={note}>
      <Button
        kind="machine-quiet"
        grow
        icon="undo"
        label={t.claim.withdraw}
        busy={act.busy}
        onPress={() => void act.withdraw(claim)}
      />
    </ActionBar>
  ) : state === 'rejected' && mine && free.length > 0 ? (
    <ActionBar note={note}>
      <Button
        kind="machine"
        grow
        icon="copy"
        label={t.claim.copy}
        busy={copy.busy}
        onPress={() =>
          void copy
            .send({ body: { title, expenseIds: free.map((expense) => expense.id) } })
            .then((next) => next && go(`/claims/${next.id}`))
        }
      />
    </ActionBar>
  ) : null;

  const tone = wide ? 'ink' : 'on-counter';
  const tools = (
    <View style={{ flexDirection: 'row' }}>
      {edits ? (
        <IconButton
          icon="edit"
          tone={tone}
          label={t.claim.rename}
          onPress={() => {
            save.clear();
            setOpen('name');
          }}
        />
      ) : null}
      {may('delete') ? (
        <IconButton
          icon="delete"
          tone={tone}
          label={t.claim.delete}
          onPress={() => {
            remove.clear();
            setOpen('delete');
          }}
        />
      ) : null}
    </View>
  );
  const says =
    state === 'closed'
      ? t.claim.closedText
      : state === 'approved' || state === 'in_payment'
        ? t.claim.onItsWay
        : (state === 'submitted' || state === 'finance_review') && mine && me.demo
          ? t.claim.demoAnswers(state)
          : claim.needsFinance && edits
            ? t.claim.needsFinance(me.company.financeAbove)
            : null;

  return (
    <Thing
      title={title}
      subtitle={mine ? line : `${t.pick(claim.owner.name)} · ${line}`}
      home={home}
      actions={tools}
      machine={machine}
    >
      <Strip>
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
            <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
              {wide ? (
                <View>
                  <Txt variant="heading" level={2}>
                    {title}
                  </Txt>
                  <Txt variant="small" tone="muted">
                    {mine ? line : `${t.pick(claim.owner.name)} · ${line}`}
                  </Txt>
                </View>
              ) : null}
              <View role="status" aria-live="polite">
                <ClaimBadge
                  state={state}
                  person={claim.waitingFor?.person?.name ?? null}
                  paidOn={claim.payment?.paidOn ?? null}
                />
              </View>
            </View>
            {wide ? tools : null}
          </View>
          <ClaimWay claim={claim} me={me.person.id} />
          {says ? (
            <Txt variant="small" tone="muted" align="center">
              {says}
            </Txt>
          ) : null}
        </View>
        {state === 'paid' ? (
          <View
            style={{ position: 'absolute', end: 14, top: wide ? 10 : 6, pointerEvents: 'none' }}
          >
            <Stamp label={t.stamp.paid} tone="ok" size={wide ? 'normal' : 'small'} />
          </View>
        ) : null}
      </Strip>

      {question ? (
        <Finding
          severity="warn"
          word={t.severity.warn}
          title={t.claim.asked(question.by?.name ?? null)}
          text={t.quote(question.text)}
        >
          {may('submit') ? (
            <Field
              label={t.claim.yourAnswer}
              value={answer}
              onChangeText={setAnswer}
              rows={2}
              maxLength={500}
            />
          ) : null}
        </Finding>
      ) : null}
      {refusal ? (
        <Finding
          severity="stop"
          word={t.severity.stop}
          title={t.claim.refusedBy(refusal.by?.name ?? null)}
          text={t.quote(refusal.text)}
        />
      ) : null}

      {odd.length > 0 && edits ? (
        <Section title={reason ? t.claim.inTheWay : t.approval.odd} count={odd.length}>
          <Strip>
            <ClaimFindings
              claim={claim}
              onOpen={toExpense}
              actionOf={actionOf}
              only={({ severity }) => severity !== 'inform'}
            />
          </Strip>
        </Section>
      ) : null}

      <Section title={t.nav.expenses} {...(expenses.length ? { count: expenses.length } : null)}>
        {expenses.length > 0 ? (
          <ClaimRoll
            claim={claim}
            open={piece}
            onOpen={setPiece}
            onPicture={(expenseId) => setLarge(expenses.findIndex((one) => one.id === expenseId))}
            {...(mine ? null : { owner: claim.owner.name })}
            below={(expense) =>
              mine ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  <Button
                    kind="quiet"
                    size="small"
                    icon="expense"
                    label={t.act.open}
                    onPress={() => toExpense(expense.id)}
                  />
                  {edits ? (
                    <Button
                      kind="plain"
                      size="small"
                      label={t.expense.takeOut}
                      busy={save.busy}
                      onPress={() => void takeOut(expense)}
                    />
                  ) : null}
                </View>
              ) : null
            }
          />
        ) : (
          <Empty icon="claim" title={t.claim.empty} />
        )}
        {edits ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 6 }}>
            <Button
              kind="quiet"
              icon="capture"
              label={t.claim.addReceipt}
              onPress={() => go(`/capture?claim=${id}&title=${encodeURIComponent(title)}`)}
            />
            <Button
              kind="quiet"
              icon="plus"
              label={t.claim.addExpenses}
              onPress={() => {
                save.clear();
                setOpen('expenses');
              }}
            />
          </View>
        ) : null}
      </Section>

      {state === 'draft' && claim.history.length === 0 ? null : (
        <Section title={t.claim.talk}>
          <Strip>
            <Talk
              claim={claim}
              me={me.person.id}
              to={claim.waitingFor?.person?.name ?? null}
              canWrite={state !== 'draft'}
            />
          </Strip>
        </Section>
      )}

      <NameSheet
        open={open === 'name'}
        title={t.claim.rename}
        name={title}
        action={t.act.save}
        busy={save.busy}
        problem={save.problem}
        onSave={(words) =>
          void put(
            expenses.map((expense) => expense.id),
            { title: words, version },
          ).then((next) => next && setOpen(null))
        }
        onClose={() => setOpen(null)}
      />
      <AddExpensesSheet
        open={open === 'expenses'}
        claim={claim}
        busy={save.busy}
        onAdd={(ids) =>
          void put(ids).then((next) => {
            if (!next) return;
            setOpen(null);
            toast({ text: t.expenses.moved(ids.length - expenses.length, title) });
          })
        }
        onClose={() => setOpen(null)}
      />
      <WhySheet expense={why} onClose={() => setWhy(null)} />
      <Confirm
        open={open === 'delete'}
        title={t.claim.delete}
        text={remove.problem ? t.problem(remove.problem) : t.claim.deleteText}
        action={t.act.delete}
        keep={t.act.keepIt}
        danger
        busy={remove.busy}
        onAction={() => void remove.send({ path, query: { version } })}
        onClose={() => setOpen(null)}
      />
      <ReceiptViewer
        receipts={expenses.map((one) => ({
          key: one.id,
          receiptId: one.receiptId,
          shop: one.merchant,
          note: `${t.day(one.spentOn)}, ${t.money(one.amount)}`,
        }))}
        at={large}
        onAt={setLarge}
        onClose={() => setLarge(null)}
      />
    </Thing>
  );
}
