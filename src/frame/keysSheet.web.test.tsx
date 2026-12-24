import { t } from '@/i18n/texts';
import { showPage } from '@/test/page';
import { priya } from '@/test/server';

import { KeysSheet } from './KeysSheet';

const close = () => {};

it('lists the keys that do something for this person, and no others', async () => {
  const employee = await showPage(<KeysSheet open me={priya} onClose={close} />, priya);
  expect(employee.text()).toContain(t.keys.goTo(t.nav.expenses));
  expect(employee.text()).not.toContain(t.keys.goTo(t.nav.approvals));
  expect(employee.text()).not.toContain(t.keys.reject);

  const accountant = {
    ...priya,
    person: { ...priya.person, role: 'finance' as const },
    can: ['approve' as const, 'see_company' as const],
  };
  const finance = await showPage(<KeysSheet open me={accountant} onClose={close} />, accountant);
  expect(finance.text()).toContain(t.keys.goTo(t.nav.approvals));
  expect(finance.text()).toContain(t.keys.reject);
  expect(finance.text()).toContain(t.keys.pin);
});
