import { View } from 'react-native';

import { useReference } from '@/api/reference';
import { Finding, Txt } from '@/design';
import { exampleOf } from '@/desk/ruleExample';
import { today } from '@/i18n/format';
import { t } from '@/i18n/texts';

import type { Rule } from './useRule';

/** What people read when the rule speaks. It changes with the values and with how strong the rule is. */
export function Example({ rule }: { rule: Pick<Rule, 'code' | 'severity' | 'settings'> }) {
  const { categories, holidays } = useReference();
  const example = exampleOf(rule, { categories, holidays, today: today() });
  if (!example) return null;
  return (
    <View style={{ gap: 4 }}>
      <Txt variant="tiny" tone="muted">
        {t.rules.example}
      </Txt>
      <Finding severity={rule.severity} {...t.finding(example.finding, example.about)} />
    </View>
  );
}
