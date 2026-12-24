import { View } from 'react-native';

import { useReference } from '@/api/reference';
import type { ExpenseSummary } from '@/api/types';
import { CategoryIcon, Check, Icon, Money, Row } from '@/design';
import { link } from '@/frame/paths';
import { t } from '@/i18n/texts';

/** An expense in a list: what for, when, in which claim, how much, and whether something is odd about it. */
export function ExpenseRow({
  expense,
  selected = false,
  picked,
  onPick,
  onHold,
}: {
  expense: ExpenseSummary;
  /** It is open beside the list. */
  selected?: boolean;
  /** While expenses are being chosen: whether this one is. */
  picked?: boolean | undefined;
  onPick?: (() => void) | undefined;
  /** A long press begins to choose. */
  onHold?: (() => void) | undefined;
}) {
  const { category } = useReference();
  const { id, merchant, spentOn, amount, amountAed, claim, findings, categoryId } = expense;
  const its = category(categoryId);
  const shop = merchant || t.expenses.noShop;
  return (
    <Row
      {...(picked === undefined ? link(`/expenses/${id}`) : { onPress: () => onPick?.() })}
      {...(onHold ? { onLongPress: onHold } : null)}
      title={shop}
      subtitle={[
        its ? t.pick(its.name) : t.capture.noCategory,
        t.day(spentOn),
        claim ? t.expenses.inClaim(claim.title) : t.expenses.notInClaim,
      ].join(' · ')}
      selected={picked ?? selected}
      leading={
        picked === undefined ? (
          <CategoryIcon category={its?.icon ?? null} />
        ) : (
          <Check bare label={shop} value={picked} onChange={() => onPick?.()} />
        )
      }
      trailing={
        <View style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <OddSign findings={findings} />
            <Money amount={amountAed.amount} bare />
          </View>
          {amount.currency === 'AED' ? null : (
            <Money
              amount={amount.amount}
              currency={amount.currency}
              variant="print-small"
              tone="muted"
            />
          )}
        </View>
      }
    />
  );
}

/** The sign of the most serious finding, with their number in words for the screen reader. */
export function OddSign({ findings }: { findings: ExpenseSummary['findings'] }) {
  if (findings.stop + findings.warn === 0) return null;
  return (
    <Icon
      name={findings.stop ? 'stop' : 'flag'}
      size={16}
      weight={2.25}
      tone={findings.stop ? 'bad' : 'ink'}
      label={t.findingCounts(findings)}
    />
  );
}
