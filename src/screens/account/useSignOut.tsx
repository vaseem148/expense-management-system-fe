import { useState } from 'react';

import { signOut } from '@/api/session';
import { Confirm } from '@/design';
import { t } from '@/i18n/texts';
import { clearOutbox, useOutbox } from '@/outbox/outbox';

/** Signing out, wherever its button stands. It asks first while receipts are only on this device: `question` belongs into the page. */
export function useSignOut() {
  const receipts = useOutbox((outbox) => outbox.items.length);
  const [asking, setAsking] = useState(false);
  async function leave(): Promise<void> {
    // Some private windows have no database. Nobody has to stay signed in because of that.
    await clearOutbox().catch(() => {});
    await signOut();
  }
  return {
    leave: () => (receipts > 0 ? setAsking(true) : void leave()),
    question: (
      <Confirm
        open={asking}
        title={t.settings.signOutTitle}
        text={t.settings.receiptsLost(receipts)}
        action={t.nav.signOut}
        keep={t.settings.stay}
        danger
        onAction={() => void leave()}
        onClose={() => setAsking(false)}
      />
    ),
  };
}
