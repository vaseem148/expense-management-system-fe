import { View } from 'react-native';

import type { Problem } from '@/api/problem';
import { Finding } from '@/design';
import { t } from '@/i18n/texts';

/** Why something did not work, at the place where it was tried. */
export function Refusal({ problem }: { problem: Problem | null }) {
  if (!problem) return null;
  return (
    <View role="alert">
      <Finding severity="stop" word={t.severity.stop} title={t.problem(problem)} />
    </View>
  );
}
