import { View } from 'react-native';

import { useReference } from '@/api/reference';
import { useMe } from '@/api/session';
import type { Claim } from '@/api/types';
import { useGet } from '@/api/useApi';
import { Meter, Section, Strip, Txt } from '@/design';
import { monthOf, shareOf } from '@/desk/inbox';
import { t } from '@/i18n/texts';

/** What this claim does to the budget of its department. Left out when nobody may tell this person. */
export function BudgetAfter({ claim }: { claim: Claim }) {
  const { department } = useReference();
  const me = useMe();
  const month = monthOf(claim);
  const departmentId = claim.owner.departmentId;
  // Managers are told the budget of their own department only, also when somebody from another one reports to them.
  const told = me.can.includes('see_company') || me.person.departmentId === departmentId;
  const budget = useGet(
    '/budgets/{departmentId}/{month}',
    { path: { departmentId, month: month ?? '' } },
    { when: month !== null && told },
  );
  const name = department(departmentId);
  const now = budget.data?.budget;
  if (!month || !name || !now) return null;
  const { mine, others } = shareOf(claim, now);
  const where = t.pick(name);
  return (
    <Section title={t.approval.budget}>
      <Strip>
        {now.budget && now.left ? (
          <View style={{ gap: 12 }}>
            <Meter
              label={t.budgets.meterAloud(where, now.spent, now.budget, now.committed, now.left)}
              budget={now.budget.amount}
              spent={now.spent.amount}
              submitted={others}
              added={mine}
              {...(now.forecast
                ? {
                    forecast: {
                      low: now.forecast.low.amount,
                      high: now.forecast.high.amount,
                    },
                  }
                : null)}
            />
            <Txt>{t.approval.after(where, now.left, month)}</Txt>
          </View>
        ) : (
          <Txt>{t.approval.noBudget(where, month)}</Txt>
        )}
      </Strip>
    </Section>
  );
}
