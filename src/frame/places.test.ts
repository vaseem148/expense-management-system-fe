import type { Role } from '@/api/types';

import { moreOf, placeOf, places, railOf, tabsOf } from './places';

const roles: Role[] = ['employee', 'manager', 'finance', 'admin'];

it.each(roles)('leaves no page of the navigation without a way to it on the phone (%s)', (role) => {
  const reachable = new Set([...tabsOf[role], ...moreOf(role)]);
  for (const key of railOf(role).flat()) expect(reachable).toContain(key);
});

it.each(roles)('offers %s nothing that would only be refused', (role) => {
  for (const key of [...tabsOf[role], ...railOf(role).flat()])
    expect(places[key].may).toContain(role);
});

it('shows each role what is its work', () => {
  expect(railOf('employee')).toEqual([['home', 'expenses', 'claims'], ['cards'], ['rules']]);
  expect(railOf('manager').flat()).toContain('approvals');
  expect(railOf('finance').flat()).toEqual(expect.arrayContaining(['vat', 'payments', 'cards']));
  expect(railOf('admin').flat()).toEqual(expect.arrayContaining(['rules', 'people', 'activity']));
  expect(railOf('employee').flat()).not.toContain('activity');
});

it('knows the page from its address', () => {
  expect(placeOf('/claims/01a2')).toBe('claims');
  expect(placeOf('/')).toBeNull();
  expect(placeOf('/nothing-here')).toBeNull();
  expect(placeOf('/constructor')).toBeNull();
});
