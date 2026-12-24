import { Page, useScreen } from '@/design';
import { firstOf } from '@/desk/inbox';
import { t } from '@/i18n/texts';

import { ApprovalPanel } from './ApprovalPanel';
import { InboxList } from './InboxList';
import { StuckNotice } from './ApprovalsLayout';
import { useInbox } from './useInbox';

export function ApprovalsScreen() {
  const { wide } = useScreen();
  const inbox = useInbox();
  if (wide) {
    // Beside the list stands the first claim that needs a head, so a decision can be made at once.
    const first = firstOf(inbox);
    return first ? <ApprovalPanel key={first} id={first} /> : null;
  }
  return (
    <Page
      head={{
        title: t.approvals.title,
        ...(inbox.claims.length ? { subtitle: t.approvals.line(inbox.all, inbox.total) } : null),
      }}
      notice={<StuckNotice />}
    >
      <InboxList inbox={inbox} chosen={null} />
    </Page>
  );
}
