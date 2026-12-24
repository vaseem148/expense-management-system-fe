import { useReference } from '@/api/reference';
import { t } from '@/i18n/texts';

/** Names in the language of the page. A name that has not arrived yet is empty: no page waits for it. */
export function useNames() {
  const { category, department } = useReference();
  return {
    category(id: string): string {
      const known = category(id);
      return known ? t.pick(known.name) : '';
    },
    department(id: string): string {
      const name = department(id);
      return name ? t.pick(name) : '';
    },
  };
}
