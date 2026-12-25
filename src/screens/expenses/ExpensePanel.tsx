import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { asProblem } from '@/api/problem';
import { useReference } from '@/api/reference';
import { useMe } from '@/api/session';
import type { Expense } from '@/api/types';
import { useGet, useSend } from '@/api/useApi';
import { newId } from '@/device/ids';
import {
  ActionBar,
  Button,
  Confirm,
  Icon,
  IconButton,
  NoticeBar,
  Row,
  Strip,
  StripLine,
  Txt,
  useScreen,
  useToast,
} from '@/design';
import { go } from '@/frame/paths';
import { NoThing, Thing } from '@/frame/Thing';
import { t } from '@/i18n/texts';
import { type Edits, fieldsOf, isReady, merge } from '@/outbox/capture';
import { usualLimit } from '@/outbox/kinds';
import { pickFiles } from '@/outbox/pick';
import { sendPicture } from '@/outbox/steps';
import { ReceiptPicture } from '@/parts/ReceiptPicture';
import { ReceiptViewer } from '@/parts/ReceiptViewer';
import { ClaimChoiceSheet } from '@/screens/claims/ClaimChoiceSheet';
import { useMove } from '@/screens/claims/useMove';

import { ExpenseStrip } from './ExpenseStrip';
import { updateOf } from './update';
import { useCheck } from './useCheck';
import { useNeighbours } from './useNeighbours';

const home = { path: '/expenses', name: t.nav.expenses };

/** What was typed but not saved, by expense. It is still there when one comes back to the page. */
const unsaved = new Map<string, { edits: Edits; version: number }>();

/** One expense: its picture, its lines, what the rules say, and everything that can still be changed. */
export function ExpensePanel({ id }: { id: string }) {
  const expense = useGet('/expenses/{id}', { path: { id } }, { live: true });
  if (!expense.data || expense.error?.code === 'not_found')
    return <NoThing query={expense} title={t.expense.title} gone={t.expense.gone} home={home} />;
  return <Shown expense={expense.data} />;
}

function Shown({ expense }: { expense: Expense }) {
  const { id, version, claim, editable, merchant, receiptId } = expense;
  const me = useMe();
  const { wide, width } = useScreen();
  const height = useWindowDimensions().height;
  const toast = useToast();
  const { category } = useReference();
  const limit = useGet('/config', {}).data?.maxFileBytes ?? usualLimit;
  const cards = useGet('/cards', {}, { when: expense.transactionId !== null }).data?.items ?? [];
  const neighbours = useNeighbours(editable ? claim?.id : undefined, id);
  const [typed, setTyped] = useState(() => unsaved.get(id) ?? null);
  const [open, setOpen] = useState<'claim' | 'delete' | null>(null);
  const [large, setLarge] = useState(false);
  const [loading, setLoading] = useState(false);
  const save = useSend('put', '/expenses/{id}');
  const { move, busy: moving, problem: notMoved } = useMove();
  const remove = useSend('delete', '/expenses/{id}', {
    done: () => {
      unsaved.delete(id);
      toast({ text: t.expense.deleted });
      go('/expenses', 'replace');
    },
  });

  const keep = (next: { edits: Edits; version: number } | null) => {
    if (next) unsaved.set(id, next);
    else unsaved.delete(id);
    setTyped(next);
  };
  const { version: _, ...before } = updateOf(expense);
  const saved = fieldsOf({ receipt: null, edits: before }, category);
  const wanted = fieldsOf({ receipt: null, edits: merge(before, typed?.edits ?? {}) }, category);
  // What makes no difference is no change: typed and taken back again, or saved by a request whose answer got lost.
  const changed = JSON.stringify(wanted) !== JSON.stringify(saved);
  const edits = editable && typed && changed ? typed.edits : null;
  const fields = edits ? wanted : saved;
  const check = useCheck(edits ? fields : null, { id, capturedAt: expense.capturedAt, receiptId });
  // Somebody has changed it since the first letter was typed. The new values are shown, what was typed stays on top of them.
  const overtaken = typed !== null && edits !== null && typed.version !== version;
  const edit = (more: Edits) =>
    keep({ edits: merge(edits ?? {}, more), version: edits && typed ? typed.version : version });

  async function store(): Promise<void> {
    if (!isReady(fields)) return;
    if (!(await save.send({ path: { id }, body: { ...fields, receiptId, version } }))) return;
    keep(null);
    toast({ text: t.page.saved });
  }
  async function putPicture(): Promise<void> {
    if (loading) return;
    const { files, refused } = await pickFiles(limit);
    const file = files[0];
    if (!file) {
      if (refused.length > 0) toast({ text: t.capture.wrongFile });
      return;
    }
    setLoading(true);
    try {
      const receipt = await sendPicture(newId(), file);
      const body = updateOf(expense, { receiptId: receipt.id });
      if (await save.send({ path: { id }, body })) toast({ text: t.page.saved });
    } catch (error) {
      toast({ text: t.problem(asProblem(error)) });
    } finally {
      setLoading(false);
    }
  }
  const takeOut = () => void move({ kind: 'none' }, [expense]);

  const mine = expense.owner.id === me.person.id;
  const last4 = cards.find(({ card }) => card.holder.id === expense.owner.id)?.card.last4;
  const problem = (edits ? save.problem : null) ?? notMoved;
  const machine = editable ? (
    <ActionBar
      note={
        problem ? (
          <Txt variant="small" tone="on-machine" align="center">
            {t.problem(problem)}
          </Txt>
        ) : null
      }
    >
      {edits ? (
        <>
          <Button
            kind="machine-quiet"
            label={t.act.cancel}
            disabled={save.busy}
            onPress={() => {
              save.clear();
              keep(null);
            }}
          />
          <Button
            kind="machine"
            grow
            icon="check"
            label={t.act.save}
            busy={save.busy}
            disabled={!isReady(fields)}
            onPress={() => void store()}
          />
        </>
      ) : (
        <Button
          kind={claim ? 'machine-quiet' : 'machine'}
          grow
          icon="claim"
          label={claim ? t.expense.move : t.expense.putInto}
          busy={moving}
          onPress={() => setOpen('claim')}
        />
      )}
    </ActionBar>
  ) : null;

  const notice = overtaken ? (
    <NoticeBar
      kind="marker"
      text={t.expense.changedElsewhere}
      action={{ label: t.page.useNew, onPress: () => keep(null) }}
    />
  ) : !editable && mine ? (
    <NoticeBar
      kind="marker"
      icon="lock"
      text={
        claim?.state === 'submitted' || claim?.state === 'finance_review'
          ? t.expense.sentTo(null)
          : t.expense.locked
      }
      {...(claim
        ? { action: { label: t.act.open, onPress: () => go(`/claims/${claim.id}`) } }
        : null)}
    />
  ) : null;

  const beside = wide && width >= 1240;
  const shop = merchant || t.expenses.noShop;
  const replace = editable ? (
    <Button
      kind="plain"
      size="small"
      icon={receiptId ? 'refresh' : 'plus'}
      label={receiptId ? t.picture.replace : t.expenses.add}
      busy={loading}
      onPress={() => void putPicture()}
    />
  ) : null;
  const picture = (
    <View style={{ alignItems: 'center', gap: 8, ...(beside ? { width: 320 } : null) }}>
      <ReceiptPicture
        receiptId={receiptId}
        shop={merchant}
        size={wide ? 'large' : 'small'}
        width={beside ? 320 : 150}
        height={beside ? Math.max(320, Math.min(620, height - 360)) : 200}
        whole={beside}
        {...(receiptId ? { onPress: () => setLarge(true) } : null)}
      />
      {replace}
    </View>
  );
  const tools = editable ? (
    <IconButton
      icon="delete"
      tone={wide ? 'ink' : 'on-counter'}
      label={t.expense.delete}
      onPress={() => {
        remove.clear();
        setOpen('delete');
      }}
    />
  ) : null;

  const strip = (
    <View style={{ gap: 18, ...(beside ? { flex: 1, minWidth: 0 } : null) }}>
      <ExpenseStrip
        fields={fields}
        unsure={new Set()}
        {...(editable ? { onEdit: edit } : null)}
        check={edits ? (check ?? expense) : expense}
        neighbours={neighbours}
        head={
          wide && tools ? (
            <View key="tools" style={{ position: 'absolute', end: 8, top: 6, zIndex: 1 }}>
              {tools}
            </View>
          ) : null
        }
        claim={
          <StripLine
            key="claim"
            label={t.capture.claim}
            value={claim?.title ?? t.expenses.notInClaim}
            {...(claim
              ? { onPress: () => go(`/claims/${claim.id}`), hint: t.act.open }
              : editable
                ? { onPress: () => setOpen('claim'), hint: t.act.change(t.capture.claim) }
                : null)}
          />
        }
        actionOf={(finding) => {
          const label = t.findingButton(finding);
          const { code, details } = finding;
          if (!label || !editable) return undefined;
          if (code === 'receipt_missing') return { label, onPress: () => void putPicture() };
          if (code === 'category_blocked') return claim ? { label, onPress: takeOut } : undefined;
          if (code === 'duplicate_receipt' && details.other) {
            const { expenseId } = details.other;
            return { label, onPress: () => go(`/expenses/${expenseId}`) };
          }
          return code === 'paid_by_card' ? { label, onPress: () => go('/cards') } : undefined;
        }}
        foot={
          edits ? (
            <Txt
              key="unsaved"
              variant="print-small"
              tone="muted"
              align="center"
              style={{ paddingTop: 12 }}
            >
              {t.expense.unsaved}
            </Txt>
          ) : null
        }
      />
      {expense.transactionId ? (
        <Strip padded={false}>
          <Row
            title={last4 ? t.expense.pinnedTo(last4) : t.paidWith.company_card}
            leading={<Icon name="pin" />}
            trailing={<Icon name="forward" size={18} tone="muted" />}
            onPress={() => go('/cards')}
          />
        </Strip>
      ) : null}
    </View>
  );

  return (
    <Thing
      title={shop}
      subtitle={[
        mine ? '' : t.pick(expense.owner.name),
        t.day(expense.spentOn),
        t.money(expense.amount),
      ]
        .filter(Boolean)
        .join(' · ')}
      home={home}
      actions={tools}
      notice={notice}
      machine={machine}
    >
      {beside ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 24 }}>
          {picture}
          {strip}
        </View>
      ) : (
        <>
          <Strip>{picture}</Strip>
          {strip}
        </>
      )}
      <ClaimChoiceSheet
        open={open === 'claim'}
        title={t.expenses.whichClaim}
        chosen={claim?.id ?? null}
        none={claim !== null}
        onChoose={(choice) =>
          void move(choice, [expense]).then((next) => {
            if (next) toast({ text: t.expenses.moved(1, next.title) });
          })
        }
        onClose={() => setOpen(null)}
      />
      <Confirm
        open={open === 'delete'}
        title={t.expense.delete}
        text={remove.problem ? t.problem(remove.problem) : t.expense.deleteText}
        action={t.act.delete}
        keep={t.act.keepIt}
        danger
        busy={remove.busy}
        onAction={() => void remove.send({ path: { id }, query: { version } })}
        onClose={() => setOpen(null)}
      />
      <ReceiptViewer
        receipts={[{ key: id, receiptId, shop: merchant, note: t.money(expense.amount) }]}
        at={large ? 0 : null}
        onAt={() => {}}
        onClose={() => setLarge(false)}
      />
    </Thing>
  );
}
