import type { Role } from '@/api/types';
import type { IconName } from '@/design';

export type PlaceKey =
  | 'home'
  | 'capture'
  | 'expenses'
  | 'claims'
  | 'approvals'
  | 'cards'
  | 'budgets'
  | 'vat'
  | 'payments'
  | 'rules'
  | 'people'
  | 'activity'
  | 'more'
  | 'settings'
  | 'about';

const everybody: Role[] = ['employee', 'manager', 'finance', 'admin'];

/**
 * Every page behind the sign-in: its icon, who finds it in the navigation, and who may open it by its address. The server checks again;
 * this keeps the app from offering what would only be refused.
 */
export const places: Record<PlaceKey, { icon: IconName; shown: Role[]; may: Role[] }> = {
  home: { icon: 'home', shown: everybody, may: everybody },
  capture: { icon: 'capture', shown: [], may: everybody },
  expenses: { icon: 'expense', shown: everybody, may: everybody },
  claims: { icon: 'claim', shown: everybody, may: everybody },
  approvals: {
    icon: 'approve',
    shown: ['manager', 'finance'],
    may: ['manager', 'finance', 'admin'],
  },
  cards: { icon: 'card', shown: ['employee', 'manager', 'finance'], may: everybody },
  budgets: {
    icon: 'budget',
    shown: ['manager', 'finance', 'admin'],
    may: ['manager', 'finance', 'admin'],
  },
  vat: { icon: 'vat', shown: ['finance'], may: ['finance', 'admin'] },
  payments: { icon: 'payment', shown: ['finance'], may: ['finance', 'admin'] },
  rules: { icon: 'rule', shown: everybody, may: everybody },
  people: { icon: 'people', shown: ['finance', 'admin'], may: ['finance', 'admin'] },
  activity: { icon: 'activity', shown: ['finance', 'admin'], may: ['finance', 'admin'] },
  more: { icon: 'more', shown: [], may: everybody },
  settings: { icon: 'settings', shown: [], may: everybody },
  about: { icon: 'about', shown: [], may: everybody },
};

/** The four tabs of the phone; the button between them is always the camera. */
export const tabsOf: Record<Role, readonly [PlaceKey, PlaceKey, PlaceKey, PlaceKey]> = {
  employee: ['home', 'expenses', 'claims', 'more'],
  manager: ['home', 'expenses', 'approvals', 'more'],
  finance: ['home', 'approvals', 'cards', 'more'],
  admin: ['home', 'expenses', 'rules', 'more'],
};

const groups: PlaceKey[][] = [
  ['home', 'expenses', 'claims'],
  ['approvals'],
  ['cards', 'budgets', 'vat', 'payments'],
  ['rules', 'people', 'activity'],
];

/** The groups of the rail on a wide screen. */
export const railOf = (role: Role): PlaceKey[][] =>
  groups
    .map((group) => group.filter((key) => places[key].shown.includes(role)))
    .filter((group) => group.length > 0);

/** What has no tab on the phone stands on the page "More". */
export const moreOf = (role: Role): PlaceKey[] =>
  railOf(role)
    .flat()
    .filter((key) => !tabsOf[role].includes(key));

/** '/claims/17' -> 'claims'. Null for pages that are for everybody: welcome, sign-in, gallery. */
export function placeOf(path: string): PlaceKey | null {
  const first = path.split('/')[1] ?? '';
  return Object.hasOwn(places, first) ? (first as PlaceKey) : null;
}
