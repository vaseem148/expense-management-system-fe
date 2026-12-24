import { useMemo } from 'react';

import type { Category, LocalText } from './types';
import { useGet } from './useApi';

/** Categories, departments, currencies and days off. They are kept on the device, so after the first start they are always there. */
export function useReference() {
  const { data } = useGet('/reference', {});
  return useMemo(() => {
    const categories = new Map(data?.categories.map((one) => [one.id, one]));
    const departments = new Map(data?.departments.map((one) => [one.id, one]));
    return {
      categories: data?.categories ?? [],
      departments: data?.departments ?? [],
      holidays: data?.holidays ?? [],
      category: (id: string | null | undefined): Category | null =>
        (id ? categories.get(id) : undefined) ?? null,
      department: (id: string): LocalText | null => departments.get(id)?.name ?? null,
    };
  }, [data]);
}
