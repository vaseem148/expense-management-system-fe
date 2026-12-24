import { Segments } from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';

/** Both pages have the same head on the phone, so that they are one tap from each other. */
export function ExpensesOrClaims({ here }: { here: 'expenses' | 'claims' }) {
  return (
    <Segments
      label={t.nav.label}
      tone="on-counter"
      value={here}
      items={[
        { value: 'expenses', label: t.nav.expenses },
        { value: 'claims', label: t.nav.claims },
      ]}
      onChange={(place) => go(`/${place}`, 'replace')}
    />
  );
}
