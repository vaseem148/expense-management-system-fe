import type { Home } from '@/api/types';
import { useMe } from '@/api/session';
import { useGet } from '@/api/useApi';
import { Row, Rows, Section, Strip } from '@/design';
import { pathOf } from '@/desk/log';
import { go, link } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { Waiting } from '@/parts/Waiting';
import { ExpenseRow } from '@/screens/expenses/ExpenseRow';

/** The own expenses, newest first. Left out for people who have none. */
export function LatestExpenses() {
  const latest = useGet(
    '/expenses',
    { query: { scope: 'mine', sort: 'newest', limit: 5 } },
    { live: 20_000 },
  );
  if (latest.data && !latest.data.items.length) return null;
  return (
    <Section
      title={t.home.latest}
      action={{ label: t.home.allExpenses, onPress: () => go('/expenses') }}
    >
      {latest.data ? (
        <Strip padded={false}>
          <Rows>
            {latest.data.items.slice(0, 5).map((expense) => (
              <ExpenseRow key={expense.id} expense={expense} />
            ))}
          </Rows>
        </Strip>
      ) : (
        <Waiting query={latest} rows={5} />
      )}
    </Section>
  );
}

/** What happened lately with the things this person may see. */
export function Lately({ activity }: Pick<Home, 'activity'>) {
  const me = useMe();
  if (!activity.length) return null;
  return (
    <Section
      title={t.home.lately}
      {...(me.can.includes('see_activity')
        ? { action: { label: t.home.allActivity, onPress: () => go('/activity') } }
        : null)}
    >
      <Strip padded={false}>
        <Rows>
          {activity.slice(0, 6).map((one) => {
            const path = pathOf(one.link);
            return (
              <Row
                key={one.id}
                title={t.activityLine(one)}
                subtitle={t.when(one.at)}
                {...(path ? link(path) : null)}
              />
            );
          })}
        </Rows>
      </Strip>
    </Section>
  );
}
