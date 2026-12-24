import type { Problem as ProblemOf } from '@/api/problem';
import { Bones, Problem } from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';

type Query = {
  error: ProblemOf | null;
  isFetching: boolean;
  refetch: () => unknown;
};

/** What stands in the place of an answer that is not here: grey lines while it comes, or what went wrong and what to do about it. */
export function Waiting({
  query,
  rows = 5,
  kind = 'rows',
}: {
  query: Query;
  rows?: number;
  kind?: 'rows' | 'strip';
}) {
  const { error } = query;
  if (!error) return <Bones label={t.page.loading} rows={rows} kind={kind} />;
  // Trying again would bring the same answer.
  if (error.code === 'not_found' || error.code === 'forbidden')
    return (
      <Problem
        icon={error.code === 'forbidden' ? 'lock' : 'search'}
        title={error.code === 'forbidden' ? t.problem(error) : t.page.notFound}
        action={{ label: t.act.backToHome, onPress: () => go('/home') }}
      />
    );
  return (
    <Problem
      title={t.page.broken}
      text={t.problem(error)}
      action={{
        label: t.act.tryAgain,
        onPress: () => void query.refetch(),
        busy: query.isFetching,
      }}
      {...(error.requestId ? { code: t.page.request(error.requestId) } : null)}
    />
  );
}
