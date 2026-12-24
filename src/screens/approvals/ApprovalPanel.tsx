import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useReference } from '@/api/reference';
import { useMe } from '@/api/session';
import type { Claim } from '@/api/types';
import { useGet } from '@/api/useApi';
import {
  Avatar,
  Badge,
  type BadgeTone,
  Bones,
  Icon,
  type IconName,
  Money,
  NoticeBar,
  Page,
  Perforation,
  Problem,
  Section,
  Stamp,
  Strip,
  Txt,
  useScreen,
  useToast,
} from '@/design';
import { decide, isMade, type Made, undo, useDecisions } from '@/desk/decisions';
import { comesNext, daysOf, whoWasQuicker } from '@/desk/inbox';
import { useKeys } from '@/frame/keys';
import { backTo, go } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { ClaimFindings } from '@/parts/ClaimFindings';
import { ClaimRoll } from '@/parts/ClaimRoll';
import { ClaimWay } from '@/parts/ClaimWay';
import { oddOf } from '@/parts/odd';
import { ReceiptViewer } from '@/parts/ReceiptViewer';
import { Talk } from '@/parts/Talk';

import { BudgetAfter } from './BudgetAfter';
import { Decide } from './Decide';
import { PictureBeside } from './PictureBeside';
import { StuckNotice } from './ApprovalsLayout';
import { useInbox } from './useInbox';

/** How long the stamp is seen before the next claim comes. */
const stampRests = 700;

/** Everything that a decision about one claim needs, in the order in which a person asks for it. */
export function ApprovalPanel({ id }: { id: string }) {
  const { wide } = useScreen();
  const claim = useGet('/claims/{id}', { path: { id } }, { live: true });
  if (!claim.data) {
    const gone = claim.error?.code === 'not_found';
    const state = claim.error ? (
      <Problem
        {...(gone ? { icon: 'search' as const } : null)}
        title={gone ? t.claim.gone : t.page.broken}
        {...(gone ? null : { text: t.problem(claim.error) })}
        action={
          gone
            ? {
                label: t.act.backTo(t.nav.approvals),
                onPress: () => go('/approvals', 'replace'),
              }
            : {
                label: t.act.tryAgain,
                onPress: () => void claim.refetch(),
                busy: claim.isFetching,
              }
        }
        {...(claim.error.requestId ? { code: t.page.request(claim.error.requestId) } : null)}
      />
    ) : (
      <Bones label={t.page.loading} kind="strip" rows={6} />
    );
    return wide ? (
      state
    ) : (
      <Page
        head={{
          title: t.approval.title,
          back: { label: t.act.backTo(t.nav.approvals), onPress: () => backTo('/approvals') },
        }}
      >
        {state}
      </Page>
    );
  }
  return <Shown claim={claim.data} />;
}

function Shown({ claim }: { claim: Claim }) {
  const { wide, width } = useScreen();
  const me = useMe();
  const toast = useToast();
  const { department } = useReference();
  const { order, claims } = useInbox();
  const made = useDecisions((all) => isMade(all.made, claim));
  const [open, setOpen] = useState<string | null>(null);
  const [beside, setBeside] = useState(0);
  const [large, setLarge] = useState<number | null>(null);
  const [fresh, setFresh] = useState(false);
  const later = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(later.current), []);

  const receipts = claim.expenses;
  const hasColumn = wide && width >= 1240;
  const at = (expenseId: string) => receipts.findIndex((one) => one.id === expenseId);
  const show = (index: number) => {
    if (index < 0 || index >= receipts.length) return;
    setBeside(index);
    if (open) setOpen(receipts[index]!.id);
  };
  const openPiece = (expenseId: string | null) => {
    setOpen(expenseId);
    if (expenseId) setBeside(at(expenseId));
  };
  const rtl = t.language === 'ar';
  useKeys(
    {
      ' ': () => setLarge(open ? at(open) : beside),
      ArrowRight: () => show(beside + (rtl ? -1 : 1)),
      ArrowLeft: () => show(beside + (rtl ? 1 : -1)),
    },
    wide && receipts.length > 0,
  );

  const act = (action: 'approve' | 'request_changes' | 'reject', reason: string) => {
    const next = comesNext(order, claim.id);
    const decision = decide({ action, claim, reason });
    setFresh(true);
    const going = () => {
      if (next) go(`/approvals/${next}`, 'replace');
      else if (wide) go('/approvals', 'replace');
      else backTo('/approvals');
    };
    later.current = setTimeout(going, action === 'request_changes' ? 0 : stampRests);
    toast({
      text: wordsAfter(action, claim, claims.find((one) => one.id === next)?.owner.name),
      action: {
        label: t.act.undo,
        onPress: () => {
          clearTimeout(later.current);
          if (!undo(decision)) return;
          setFresh(false);
          go(`/approvals/${claim.id}`, 'replace');
        },
      },
    });
  };

  const mine = claim.owner.id === me.person.id;
  const myTurn =
    claim.waitingFor?.step === 'manager'
      ? claim.waitingFor.person?.id === me.person.id
      : claim.waitingFor?.step === 'finance' && me.person.role === 'finance';
  const may = claim.actions.includes('approve') && !made;
  const quicker = may || made ? null : whoWasQuicker(claim, me.person.id);
  const notice = mine
    ? t.approval.own
    : myTurn && !may && !made
      ? t.approval.shared
      : quicker
        ? t.decidedMeanwhile(quicker.kind, quicker.by?.name ?? null, quicker.at)
        : null;

  const name = t.pick(claim.owner.name);
  const place = department(claim.owner.departmentId);
  const where = place ? t.pick(place) : '';
  const days = daysOf(claim.expenses);
  const odd = oddOf(claim).length;

  const head = (
    <Strip>
      <View style={{ gap: 14 }}>
        {wide ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Avatar name={name} size={48} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="heading" level={2}>
                {name}
              </Txt>
              <Txt variant="small" tone="muted">
                {where}
              </Txt>
            </View>
            <StateOf claim={claim} />
          </View>
        ) : (
          <StateOf claim={claim} />
        )}
        <View style={{ gap: 2 }}>
          <Txt variant="strong">{claim.title}</Txt>
          <View style={{ flexDirection: 'row' }}>
            <Money amount={claim.total.amount} variant="print-total" />
          </View>
          <Txt variant="small" tone="muted">
            {t.approval.summary(claim.expenses.length, days ? t.range(...days) : '')}
          </Txt>
        </View>
        <ClaimWay claim={claim} me={me.person.id} />
        {claim.state === 'finance_review' && !may ? (
          <Txt variant="small" align="center">
            {t.approval.nowFinance(me.company.financeAbove)}
          </Txt>
        ) : null}
      </View>
      <StampOf claim={claim} made={made} animate={fresh} />
    </Strip>
  );

  const content = (
    <>
      {head}
      <Section title={t.approval.odd} {...(odd ? { count: odd } : null)}>
        <Strip>
          {odd ? (
            <ClaimFindings
              claim={claim}
              owner={claim.owner.name}
              onOpen={(expenseId) => {
                openPiece(expenseId);
                if (!hasColumn) setLarge(at(expenseId));
              }}
            />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="check" tone="ok" weight={2.5} />
              <Txt style={{ flex: 1 }}>{t.approval.clean}</Txt>
            </View>
          )}
        </Strip>
      </Section>
      <Section title={t.approval.receipts} count={claim.expenses.length}>
        <ClaimRoll
          claim={claim}
          owner={claim.owner.name}
          open={open}
          onOpen={openPiece}
          onPicture={(expenseId) => setLarge(at(expenseId))}
          picture={!hasColumn}
        />
      </Section>
      <BudgetAfter claim={claim} />
      <Section title={t.claim.talk}>
        <Strip>
          <Talk
            claim={claim}
            me={me.person.id}
            to={mine ? null : claim.owner.name}
            canWrite={claim.state !== 'draft' && notice !== t.approval.shared}
          />
        </Strip>
      </Section>
    </>
  );

  const viewer = (
    <ReceiptViewer
      receipts={receipts.map((one) => ({
        key: one.id,
        receiptId: one.receiptId,
        shop: one.merchant,
        note: `${t.day(one.spentOn)}, ${t.money(one.amount)}`,
      }))}
      at={large}
      onAt={(index) => {
        setLarge(index);
        show(index);
      }}
      onClose={() => setLarge(null)}
    />
  );
  const buttons = may ? <Decide claim={claim} onDecide={act} /> : null;
  const line = notice ? <NoticeBar text={notice} kind="marker" /> : null;

  if (!wide)
    return (
      <Page
        head={{
          title: name,
          subtitle: where,
          back: { label: t.act.backTo(t.nav.approvals), onPress: () => backTo('/approvals') },
        }}
        notice={
          <>
            <StuckNotice />
            {line}
          </>
        }
        actions={buttons}
      >
        {content}
        {viewer}
      </Page>
    );
  return (
    <View style={{ flex: 1, minHeight: 0, gap: 12 }}>
      <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', gap: 24 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 24, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {line ? <Rounded>{line}</Rounded> : null}
          {content}
        </ScrollView>
        {hasColumn && receipts.length ? (
          <PictureBeside
            receipts={receipts}
            at={beside}
            onAt={show}
            onLarge={() => setLarge(beside)}
          />
        ) : null}
      </View>
      {buttons ? <View style={{ marginHorizontal: -32 }}>{buttons}</View> : null}
      {viewer}
    </View>
  );
}

const Rounded = ({ children }: { children: ReactNode }) => (
  <View style={{ borderRadius: 12, overflow: 'hidden' }}>{children}</View>
);

function wordsAfter(
  action: 'approve' | 'request_changes' | 'reject',
  claim: Claim,
  next: Claim['owner']['name'] | undefined,
): string {
  if (action === 'approve') return next ? t.approval.approvedNext(next) : t.approval.approved;
  if (action === 'reject') return t.approval.rejected;
  return t.approval.sentBack(claim.owner.name);
}

const looks: Record<Claim['state'], { tone: BadgeTone; icon: IconName }> = {
  draft: { tone: 'plain', icon: 'edit' },
  submitted: { tone: 'wait', icon: 'hourglass' },
  finance_review: { tone: 'wait', icon: 'hourglass' },
  changes_requested: { tone: 'marker', icon: 'reply' },
  approved: { tone: 'ok', icon: 'check' },
  in_payment: { tone: 'ok', icon: 'payment' },
  paid: { tone: 'done', icon: 'check' },
  closed: { tone: 'done', icon: 'check' },
  rejected: { tone: 'bad', icon: 'close' },
};

function StateOf({ claim }: { claim: Claim }) {
  return (
    <Badge
      {...looks[claim.state]}
      label={t.claimState(claim.state, {
        person: claim.waitingFor?.person?.name ?? null,
        paidOn: claim.payment?.paidOn ?? null,
      })}
    />
  );
}

/** What was decided, over the head of the claim: here a moment ago, or before. */
function StampOf({ claim, made, animate }: { claim: Claim; made: Made | null; animate: boolean }) {
  const done = made?.job.action;
  const action = done === 'approve_together' ? 'approve' : done;
  const approved =
    action === 'approve' || ['approved', 'in_payment', 'closed'].includes(claim.state);
  const look =
    action === 'reject' || claim.state === 'rejected'
      ? ({ label: t.stamp.rejected, tone: 'bad' } as const)
      : claim.state === 'paid'
        ? ({ label: t.stamp.paid, tone: 'ok' } as const)
        : approved
          ? ({ label: t.stamp.approved, tone: 'ok' } as const)
          : null;
  return (
    <>
      {look ? (
        <View style={{ position: 'absolute', end: 18, top: 78, pointerEvents: 'none' }}>
          <Stamp key={look.label} {...look} animate={animate} />
        </View>
      ) : null}
      {action === 'request_changes' ? (
        <>
          <Perforation />
          <Badge tone="marker" icon="reply" label={t.approval.sentBack(claim.owner.name)} />
        </>
      ) : null}
    </>
  );
}
