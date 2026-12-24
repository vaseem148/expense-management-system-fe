import { useQueryClient } from '@tanstack/react-query';

import type { Schema } from '@/api/types';
import { keyOf, useSend } from '@/api/useApi';

export type Rule = Schema<'Rule'>;
export type RuleSettings = Schema<'RuleSettings'>;
type Change = Partial<Pick<Rule, 'active' | 'severity' | 'settings'>>;

/** Changes one rule. The answer stands in the list at once, so a switch never jumps back for a moment. */
export function useRule(rule: Rule) {
  const queries = useQueryClient();
  const { send, busy, problem, clear } = useSend('put', '/rules/{code}', {
    done: (changed) =>
      queries.setQueryData<Schema<'RuleList'>>(
        keyOf('/rules', {}),
        (list) =>
          list && {
            items: list.items.map((one) => (one.code === changed.code ? changed : one)),
          },
      ),
  });
  const change = async (wish: Change): Promise<boolean> => {
    const { active, severity, settings, version } = rule;
    const answer = await send({
      path: { code: rule.code },
      body: { active, severity, settings, version, ...wish },
    });
    return answer !== null;
  };
  return { change, busy, problem, clear };
}
