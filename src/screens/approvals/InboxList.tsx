import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useConnection } from '@/api/connection';
import { useReference } from '@/api/reference';
import { useMe } from '@/api/session';
import type { Schema } from '@/api/types';
import { useGet } from '@/api/useApi';
import {
  Avatar,
  Bones,
  Button,
  Check,
  Empty,
  Finding,
  Icon,
  Money,
  Problem,
  Row,
  Rows,
  Section,
  Stamp,
  Strip,
  Txt,
  useScreen,
  useToast,
} from '@/design';
import { decide, undo } from '@/desk/decisions';
import { pathOf } from '@/desk/log';
import { go, link } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { today } from '@/i18n/format';

import { type InboxNow, sumOf } from './useInbox';

type Approval = Schema<'Approval'>;

const open = (id: string, wide: boolean) => go(`/approvals/${id}`, wide ? 'replace' : 'push');

/** First what can go through together, then what needs a head. */
export function InboxList({ inbox, chosen }: { inbox: InboxNow; chosen: string | null }) {
  const [stamped, setStamped] = useState<Approval[] | null>(null);
  const clean = stamped ?? inbox.clean;
  if (inbox.problem)
    return (
      <Problem
        title={t.page.broken}
        text={t.problem(inbox.problem)}
        action={{ label: t.act.tryAgain, onPress: inbox.again, busy: inbox.trying }}
        {...(inbox.problem.requestId ? { code: t.page.request(inbox.problem.requestId) } : null)}
      />
    );
  if (!inbox.ready) return <Bones label={t.page.loading} rows={5} />;
  return (
    <View style={{ gap: 28 }}>
      {clean.length ? (
        <Clean
          items={clean}
          chosen={chosen}
          stamped={stamped !== null}
          onStamp={(items) => setStamped(items)}
          onGone={() => setStamped(null)}
        />
      ) : null}
      {inbox.odd.length ? (
        <Section title={t.approvals.lookAtThese} count={inbox.odd.length}>
          <View role="list" style={{ gap: 12 }}>
            {inbox.odd.map((item) => (
              <View role="listitem" key={item.claim.id}>
                <OddOne item={item} chosen={chosen === item.claim.id} />
              </View>
            ))}
          </View>
        </Section>
      ) : null}
      {clean.length || inbox.odd.length ? null : <NothingWaits />}
      <DecidedToday />
    </View>
  );
}

/** Claims without a single question: all receipts are there, all within the rules. One press for all of them. */
function Clean({
  items,
  chosen,
  stamped,
  onStamp,
  onGone,
}: {
  items: Approval[];
  chosen: string | null;
  stamped: boolean;
  onStamp: (items: Approval[]) => void;
  onGone: () => void;
}) {
  const { wide } = useScreen();
  const toast = useToast();
  const online = useConnection((now) => now.online);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const picked = items.filter((item) => !off.has(item.claim.id)).map((item) => item.claim);
  useEffect(() => {
    if (!stamped) return;
    const timer = setTimeout(onGone, 900);
    return () => clearTimeout(timer);
  }, [stamped, onGone]);
  const approve = () => {
    if (stamped || !picked.length) return;
    onStamp(items.filter((item) => !off.has(item.claim.id)));
    const id = decide({ action: 'approve_together', claims: picked });
    toast({
      text: t.approvals.approvedTogether(picked.length),
      action: { label: t.act.undo, onPress: () => void undo(id) },
    });
  };
  return (
    <Strip padded={false}>
      <View style={{ padding: wide ? 20 : 16, paddingBottom: 8, gap: 2 }}>
        <Txt variant="heading" level={2}>
          {t.approvals.clean(items.length)}
        </Txt>
        <Txt variant="small" tone="muted">
          {t.approvals.cleanText(sumOf(picked))}
        </Txt>
      </View>
      <View role="list" style={{ opacity: stamped ? 0.35 : 1 }}>
        {items.map(({ claim }) => {
          const label = `${t.pick(claim.owner.name)}, ${claim.title}, ${t.money(claim.total)}`;
          const here = chosen === claim.id;
          return (
            <View
              role="listitem"
              key={claim.id}
              className={here ? 'bg-sunken' : ''}
              style={{ flexDirection: 'row', alignItems: 'center', paddingStart: wide ? 20 : 16 }}
            >
              <Check
                bare
                label={label}
                value={!off.has(claim.id)}
                onChange={(on) =>
                  setOff((now) => {
                    const next = new Set(now);
                    if (on) next.delete(claim.id);
                    else next.add(claim.id);
                    return next;
                  })
                }
              />
              <Pressable
                role="link"
                aria-label={label}
                {...link(`/approvals/${claim.id}`)}
                onPress={() => open(claim.id, wide)}
                className="web:hover:bg-sunken active:bg-sunken"
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 56,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  paddingHorizontal: 8,
                  paddingEnd: wide ? 20 : 16,
                }}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt variant="strong" lines={1}>
                    {t.pick(claim.owner.name)}
                  </Txt>
                  <Txt variant="small" tone="muted" lines={2}>
                    {claim.title}
                  </Txt>
                </View>
                <Money amount={claim.total.amount} bare />
              </Pressable>
            </View>
          );
        })}
      </View>
      <View style={{ padding: wide ? 20 : 16, paddingTop: 12 }}>
        <Button
          label={t.approvals.approveThese(picked.length)}
          icon="check-all"
          disabled={!picked.length || !online || stamped}
          {...(online ? null : { reason: t.page.needsNetwork })}
          onPress={approve}
        />
      </View>
      {stamped ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            start: 0,
            end: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Stamp animate label={t.stamp.approved} />
        </View>
      ) : null}
    </Strip>
  );
}

/** A claim with something odd: who, what for, how much, and the one sentence that matters most. */
function OddOne({ item, chosen }: { item: Approval; chosen: boolean }) {
  const { wide } = useScreen();
  const { category } = useReference();
  const { claim, notable, managerBy } = item;
  const first = notable[0];
  const more = claim.findings.stop + claim.findings.warn - 1;
  const inset = wide ? 20 : 16;
  return (
    <Pressable
      role="link"
      aria-current={chosen ? 'page' : undefined}
      {...link(`/approvals/${claim.id}`)}
      onPress={() => open(claim.id, wide)}
    >
      <Strip padded={false}>
        <View
          className={chosen ? 'bg-sunken' : 'web:hover:bg-sunken'}
          style={{ paddingHorizontal: inset, paddingTop: 14, paddingBottom: 12, gap: 10 }}
        >
          {chosen ? (
            <View
              aria-hidden
              className="bg-ink"
              style={{ position: 'absolute', top: 0, bottom: 0, start: 0, width: 4 }}
            />
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={t.pick(claim.owner.name)} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="strong" lines={1}>
                {t.pick(claim.owner.name)}
              </Txt>
              <Txt variant="small" tone="muted" lines={2}>
                {claim.title}
              </Txt>
            </View>
            <Money amount={claim.total.amount} bare />
          </View>
          {first ? (
            <Finding
              severity={first.severity}
              word={t.severity[first.severity]}
              title={
                t.finding(first, {
                  category: category(first.details.categoryId ?? item.categories[0]),
                  owner: claim.owner.name,
                }).title
              }
            />
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 }}>
            <Txt variant="small" tone="muted" style={{ flexGrow: 1 }}>
              {t.approvals.since(claim.expenses, claim.submittedAt ?? claim.createdAt)}
            </Txt>
            {more > 0 ? (
              <Txt variant="small" style={{ fontFamily: 'Cairo-700' }}>
                {t.approvals.more(more)}
              </Txt>
            ) : null}
          </View>
          {managerBy ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="approve" size={15} tone="ok" />
              <Txt variant="small" tone="muted">
                {t.approvals.approvedBy(managerBy.name)}
              </Txt>
            </View>
          ) : null}
        </View>
      </Strip>
    </Pressable>
  );
}

const deciding = new Set(['claim_approved', 'claim_sent_back', 'claim_rejected']);

/** Decisions of today. The frame reads this answer every twenty seconds anyway. */
function useDecidedToday() {
  const home = useGet('/home', {});
  const now = today();
  return (home.data?.activity ?? []).filter(
    (one) => deciding.has(one.kind) && t.dayOf(one.at) === now,
  );
}

function DecidedToday() {
  const [shown, setShown] = useState(false);
  const decided = useDecidedToday();
  if (!decided.length) return null;
  return (
    <Section
      title={t.approvals.decidedToday}
      count={decided.length}
      action={{
        label: shown ? t.act.showLess : t.act.showAll,
        onPress: () => setShown(!shown),
      }}
    >
      {shown ? (
        <Strip padded={false}>
          <Rows>
            {decided.map((one) => {
              const path = pathOf(one.link)?.replace('/claims/', '/approvals/');
              return (
                <Row
                  key={one.id}
                  title={t.activityLine(one)}
                  subtitle={t.time(one.at)}
                  {...(path ? { onPress: () => go(path) } : null)}
                />
              );
            })}
          </Rows>
        </Strip>
      ) : null}
    </Section>
  );
}

function NothingWaits() {
  const me = useMe();
  const last = useDecidedToday().find((one) => one.by?.id === me.person.id);
  return (
    <Empty
      icon="approve"
      title={last ? t.approvals.emptySince(last.at) : t.approvals.empty}
      link={{ label: t.act.backToHome, onPress: () => go('/home') }}
    />
  );
}
