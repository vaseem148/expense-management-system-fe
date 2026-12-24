import { type ReactNode, useState } from 'react';

import { ActionBar, Button, Txt, useToast } from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { ClaimChoiceSheet } from '@/screens/claims/ClaimChoiceSheet';
import { useMove } from '@/screens/claims/useMove';

import { useFilter, type useExpenses } from './useExpenses';

/**
 * Choosing several expenses and putting them into a claim. Only those that are in none can be chosen, so the list shows only these as long
 * as somebody chooses.
 */
export function usePicking({ items }: ReturnType<typeof useExpenses>) {
  const toast = useToast();
  const { move, busy, problem } = useMove();
  const [picked, setPicked] = useState<ReadonlySet<string> | null>(null);
  const [asking, setAsking] = useState(false);
  const chosen = items.filter(({ id }) => picked?.has(id));

  const begin = (id?: string) => {
    useFilter.setState({ show: 'loose' });
    setPicked(new Set(id ? [id] : []));
  };
  const end = () => {
    useFilter.setState({ show: 'all' });
    setPicked(null);
  };
  const toggle = (id: string) => {
    const next = new Set(picked);
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  };

  const machine: ReactNode = picked ? (
    <ActionBar
      note={
        problem ? (
          <Txt variant="small" tone="on-machine" align="center">
            {t.problem(problem)}
          </Txt>
        ) : null
      }
    >
      <Button kind="machine-quiet" label={t.act.cancel} disabled={busy} onPress={end} />
      <Button
        kind="machine"
        grow
        icon="claim"
        label={t.expenses.putIntoClaim(chosen.length)}
        busy={busy}
        disabled={chosen.length === 0}
        onPress={() => setAsking(true)}
      />
    </ActionBar>
  ) : null;

  const sheet: ReactNode = (
    <ClaimChoiceSheet
      open={asking}
      title={t.expenses.whichClaim}
      none={false}
      onChoose={(choice) =>
        void move(choice, chosen).then((claim) => {
          if (!claim) return;
          toast({ text: t.expenses.moved(chosen.length, claim.title) });
          end();
          go(`/claims/${claim.id}`);
        })
      }
      onClose={() => setAsking(false)}
    />
  );
  return { picked, setPicked, begin, end, toggle, machine, sheet };
}
