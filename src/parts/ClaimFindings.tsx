import { Pressable, View } from 'react-native';

import { useReference } from '@/api/reference';
import type { Claim, Expense, Finding as FindingOf, LocalText } from '@/api/types';
import { Finding, Icon, Txt } from '@/design';
import { t } from '@/i18n/texts';

import { type Odd, oddOf } from './odd';

/**
 * What the rules say about a claim, each with the receipt it is about, which can be pressed. `owner` is named in the sentences when
 * somebody else reads them. `actionOf` gives the button of a finding, for the person who can do something about it.
 */
export function ClaimFindings({
  claim,
  owner,
  onOpen,
  actionOf,
  only = () => true,
}: {
  claim: Claim;
  owner?: LocalText;
  onOpen: (expenseId: string) => void;
  actionOf?: (odd: Odd) => { label: string; onPress: () => void } | undefined;
  only?: (finding: FindingOf) => boolean;
}) {
  return (
    <View role="list" style={{ gap: 14 }}>
      {oddOf(claim)
        .filter((odd) => only(odd.finding))
        .map((odd) => (
          <View role="listitem" key={`${odd.expense.id} ${odd.finding.code}`} style={{ gap: 4 }}>
            <OfExpense expense={odd.expense} onPress={() => onOpen(odd.expense.id)} />
            <OneFinding odd={odd} owner={owner} action={actionOf?.(odd)} />
          </View>
        ))}
    </View>
  );
}

export function OneFinding({
  odd: { expense, finding, answer },
  owner,
  action,
}: {
  odd: Odd;
  owner?: LocalText | undefined;
  action?: { label: string; onPress: () => void } | undefined;
}) {
  const { category } = useReference();
  const about = {
    category: category(expense.categoryId),
    merchant: expense.merchant,
    ...(owner ? { owner } : null),
  };
  return (
    <Finding
      severity={finding.severity}
      {...t.finding(finding, about)}
      {...(answer ? { answer: t.quote(answer) } : null)}
      {...(action ? { action } : null)}
    />
  );
}

function OfExpense({ expense, onPress }: { expense: Expense; onPress: () => void }) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      hitSlop={8}
      className="web:hover:bg-sunken active:bg-sunken"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        alignSelf: 'flex-start',
        borderRadius: 6,
      }}
    >
      <Txt variant="small" tone="muted" style={{ flexShrink: 1 }}>
        {[expense.merchant || t.expenses.noShop, t.day(expense.spentOn), t.money(expense.amountAed)]
          .map((one, at) => (at === 0 ? t.safe(one) : one))
          .join(' · ')}
      </Txt>
      <Icon name="forward" size={14} tone="muted" />
    </Pressable>
  );
}
