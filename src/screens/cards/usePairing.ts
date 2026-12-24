import { useEffect, useRef, useState } from 'react';

import type { Schema } from '@/api/types';
import { useToast } from '@/design';
import { pin, undoPin } from '@/desk/pins';
import { t } from '@/i18n/texts';

import type { Transaction } from './useCards';

export type Suggestion = Schema<'Suggestion'>;
export type Pinned = { payment: Transaction; suggestion: Suggestion };

/** How long two things that belong together are seen on each other before they leave the list. */
const slides = 900;

/** Pinning and refusing with their messages. `sliding` is the pair that was pinned a moment ago. */
export function usePairing() {
  const toast = useToast();
  const [sliding, setSliding] = useState<Pinned | null>(null);
  const later = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(later.current), []);
  const act = (action: 'match' | 'refuse', { payment, suggestion }: Pinned) => {
    const key = pin({ action, payment, expenseId: suggestion.expense.id });
    clearTimeout(later.current);
    setSliding(action === 'match' ? { payment, suggestion } : null);
    later.current = setTimeout(() => setSliding(null), slides);
    toast({
      text: action === 'match' ? t.cards.pinned : t.cards.refused,
      action: {
        label: t.act.undo,
        onPress: () => {
          setSliding(null);
          undoPin(key);
        },
      },
    });
  };
  return { sliding, act };
}
