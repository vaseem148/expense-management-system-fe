import { useState } from 'react';

import { Page, useScreen } from '@/design';
import { ExpensesOrClaims } from '@/screens/expenses/ExpensesOrClaims';
import { t } from '@/i18n/texts';

import { ClaimPanel } from './ClaimPanel';
import { ClaimsList } from './ClaimsList';
import { NewClaimSheet } from './NameSheet';
import { useClaims } from './useClaims';

export function ClaimsScreen() {
  const { wide } = useScreen();
  return wide ? <First /> : <List />;
}

/** On a wide screen the list stands beside it already, so the first claim is open. */
function First() {
  const { first } = useClaims();
  return first ? <ClaimPanel key={first} id={first} /> : null;
}

function List() {
  const claims = useClaims();
  const [naming, setNaming] = useState(false);
  return (
    <Page
      lap={false}
      head={{ title: t.claims.title, children: <ExpensesOrClaims here="claims" /> }}
    >
      <ClaimsList claims={claims} chosen={null} onNew={() => setNaming(true)} />
      <NewClaimSheet open={naming} onClose={() => setNaming(false)} />
    </Page>
  );
}
