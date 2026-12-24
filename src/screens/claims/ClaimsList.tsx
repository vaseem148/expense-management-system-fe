import { useState } from 'react';
import { View } from 'react-native';

import type { ClaimSummary } from '@/api/types';
import {
  Bones,
  Button,
  Empty,
  Icon,
  Marker,
  Money,
  Problem,
  Row,
  Rows,
  Section,
  Strip,
  Txt,
  useScreen,
} from '@/design';
import { link } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { ClaimBadge } from '@/parts/ClaimBadge';

import type { useClaims } from './useClaims';

/** So many finished claims are shown before "Show all". */
const fewDone = 5;

/** My claims: what I still have to do, what others have, what is over. */
export function ClaimsList({
  claims: { answer, empty, inHands, onTheWay, done },
  chosen,
  onNew,
}: {
  claims: ReturnType<typeof useClaims>;
  chosen: string | null;
  onNew: () => void;
}) {
  const { wide } = useScreen();
  const [all, setAll] = useState(false);
  if (!answer.data)
    return answer.error ? (
      <Problem
        title={t.page.broken}
        text={t.problem(answer.error)}
        action={{
          label: t.act.tryAgain,
          onPress: () => void answer.refetch(),
          busy: answer.isFetching,
        }}
        {...(answer.error.requestId ? { code: t.page.request(answer.error.requestId) } : null)}
      />
    ) : (
      <Bones label={t.page.loading} rows={5} />
    );
  if (empty)
    return (
      <Empty
        icon="claim"
        title={t.home.first}
        text={t.claims.empty}
        action={{ label: t.expenses.add, icon: 'capture', onPress: link('/capture').onPress }}
        link={{ label: t.claims.new, onPress: onNew }}
      />
    );
  const rows = (items: ClaimSummary[]) =>
    items.map((claim) => <OneClaim key={claim.id} claim={claim} selected={claim.id === chosen} />);
  return (
    <View style={{ gap: wide ? 24 : 20 }}>
      <Section
        title={t.claims.inYourHands}
        {...(inHands.length ? { count: inHands.length } : null)}
      >
        {/* A straight edge: these still hang in the machine. */}
        <Strip padded={false} edge="straight">
          <Rows>
            {rows(inHands)}
            {wide && inHands.length > 0 ? null : (
              <Row title={t.claims.new} leading={<Icon name="plus" />} onPress={onNew} />
            )}
          </Rows>
        </Strip>
      </Section>
      {onTheWay.length ? (
        <Section title={t.claims.onTheWay} count={onTheWay.length}>
          <Strip padded={false}>
            <Rows>{rows(onTheWay)}</Rows>
          </Strip>
        </Section>
      ) : null}
      {done.length ? (
        <Section title={t.claims.done} count={done.length}>
          <Strip padded={false}>
            <Rows>{rows(all ? done : done.slice(0, fewDone))}</Rows>
          </Strip>
          {done.length > fewDone ? (
            <Button
              kind="plain"
              size="small"
              label={all ? t.act.showLess : t.act.showAll}
              onPress={() => setAll(!all)}
            />
          ) : null}
        </Section>
      ) : null}
    </View>
  );
}

function OneClaim({ claim, selected }: { claim: ClaimSummary; selected: boolean }) {
  const { wide } = useScreen();
  const { id, title, state, total, expenses, findings, submittedAt, createdAt } = claim;
  const mine = state === 'draft' || state === 'changes_requested';
  return (
    <Row
      {...link(`/claims/${id}`)}
      title={title}
      subtitle={t.claims.line(expenses, t.nearDay(t.dayOf(submittedAt ?? createdAt)))}
      selected={wide && selected}
      trailing={
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Money amount={total.amount} bare />
          <ClaimBadge state={state} />
        </View>
      }
    >
      {mine && findings.stop > 0 ? (
        <Marker>
          <Icon name="stop" size={14} tone="on-marker" />
          <Txt variant="small" tone="on-marker">
            {t.findingCounts(findings)}
          </Txt>
        </Marker>
      ) : null}
    </Row>
  );
}
