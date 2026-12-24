import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import type { ClaimSummary, Home } from '@/api/types';
import { useGet } from '@/api/useApi';
import { Button, Money, Slot, Strip, StripLine, Txt, useScreen } from '@/design';
import { addMonths } from '@/desk/budgets';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { useSubmit } from '@/screens/claims/useSubmit';

import { isNew } from './needs';

/** The month as a receipt that hangs from the machine: how much it was, and where the own money is now. */
export function MonthStrip({ home }: { home: Home }) {
  const { wide } = useScreen();
  const { month, mine, finance } = home;
  return (
    <View>
      <Slot />
      <Strip style={{ marginHorizontal: wide ? 12 : 10 }}>
        <View style={{ paddingTop: 8, paddingBottom: 10 }}>
          <Txt variant="small" tone="muted" level={2}>
            {t.home.month(month.month, month.scope)}
          </Txt>
          <View style={{ flexDirection: 'row' }}>
            <Money amount={month.total.amount} variant="print-total" />
          </View>
          <Txt variant="small" tone="muted">
            {isNew(home)
              ? t.home.first
              : t.home.compared(month.total, month.previous, addMonths(month.month, -1))}
          </Txt>
        </View>
        {isNew(home) ? (
          <Button
            icon="capture"
            label={t.home.trySample}
            onPress={() => go('/capture?sample=karak')}
          />
        ) : month.scope === 'mine' ? (
          <OwnMoney mine={mine} />
        ) : (
          <View>
            {finance ? (
              <>
                <StripLine
                  label={t.home.financeVat}
                  amount={finance.vatReclaimed.amount}
                  onPress={() => go('/vat')}
                />
                <StripLine
                  label={t.home.financePay}
                  amount={finance.toPay.total.amount}
                  onPress={() => go('/payments')}
                />
                <StripLine
                  label={t.home.financeCards}
                  amount={finance.openCards.total.amount}
                  onPress={() => go('/cards')}
                />
              </>
            ) : null}
            {mine.payable.count ? (
              <StripLine
                label={t.home.payable}
                amount={mine.payable.total.amount}
                onPress={() => go('/claims')}
              />
            ) : null}
          </View>
        )}
      </Strip>
    </View>
  );
}

function OwnMoney({ mine }: { mine: Home['mine'] }) {
  const claims = () => go('/claims');
  return (
    <View style={{ gap: 12 }}>
      <View>
        <StripLine label={t.home.waiting} amount={mine.waiting.total.amount} onPress={claims} />
        <StripLine label={t.home.payable} amount={mine.payable.total.amount} onPress={claims} />
        <StripLine label={t.home.drafts} amount={mine.drafts.total.amount} onPress={claims} />
        {mine.owed.count ? (
          <StripLine
            label={t.repaymentState.open}
            amount={mine.owed.total.amount}
            onPress={() => go('/cards')}
          />
        ) : null}
      </View>
      {mine.drafts.count ? <ReadyDraft /> : null}
    </View>
  );
}

/** Nothing stops it. When a rule still wants to know something, the claim opens and asks. */
const isReady = ({ state, expenses, findings }: ClaimSummary) =>
  state === 'draft' && expenses > 0 && findings.stop === 0;

function ReadyDraft() {
  const drafts = useGet(
    '/claims',
    { query: { state: 'draft', scope: 'mine', limit: 10 } },
    { live: true },
  );
  const online = useConnection((now) => now.online);
  const { submit, busy } = useSubmit();
  const draft = drafts.data?.items.find(isReady);
  if (!draft) return null;
  const send = async () => {
    if (!(await submit(draft))) go(`/claims/${draft.id}`);
  };
  return (
    <Button
      icon="send"
      label={t.home.submitDraft(draft.title)}
      busy={busy}
      disabled={!online}
      {...(online ? null : { reason: t.page.needsNetwork })}
      onPress={() => void send()}
    />
  );
}
