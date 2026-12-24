import { act } from 'react';

import type { Role, Schema } from '@/api/types';
import { example, find, openPage, pressOn, screenOf, seen, until, write } from '@/test/desk';
import { clear } from '@/test/web';

import { PeopleScreen } from './PeopleScreen';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

type Person = Schema<'Person'>;
const put = 'PUT /people/{id}';
const refusal = (code: string, status: number, more: object = {}) =>
  Response.json(
    { type: 'about:blank', title: code, status, code, ...more },
    { status, headers: { 'content-type': 'application/problem+json' } },
  );

/** Layla of the shared company, and Sara, Nadia and Khalid of the visitor's own people. Sara reports to Nadia. */
async function company(): Promise<[Person, Person, Person, Person]> {
  const { items } = await example<{ items: Person[] }>('/people', 'admin');
  const [layla, sara] = items as [Person, Person];
  const own = (end: string, en: string, ar: string): Person => ({
    ...layla,
    id: layla.id.slice(0, -3) + end,
    name: { en, ar },
    email: `${en.split(' ')[0]!.toLowerCase()}@seventhdune.example`,
    editable: true,
    version: 4,
  });
  const nadia = own('591', 'Nadia Rahman', 'نادية رحمن');
  return [layla, { ...sara, managerId: nadia.id }, nadia, own('592', 'Khalid Nasser', 'خالد ناصر')];
}

async function open(role: Role, replies: Parameters<typeof openPage>[2] = {}) {
  const items = await company();
  const server = await openPage(<PeopleScreen />, role, {
    'GET /people': () => ({ items, page: 1, limit: 30, total: items.length }) as never,
    ...replies,
  });
  await until(() => seen('Layla Mansour') && seen('Khalid Nasser'));
  return server;
}
const rowOf = (name: string) =>
  // Before the name stand the two letters of the avatar.
  [...document.querySelectorAll<HTMLElement>('[data-row]')].find(
    (row) => row.textContent?.indexOf(name) === 2,
  )!;
const openRow = (name: string) => act(async () => rowOf(name).click());

beforeEach(() => screenOf(1440));
afterEach(clear);

it('shows who works here and whom they report to, and asks the server for a role or a word', async () => {
  const server = await open('finance');
  await until(() => rowOf('Sara Haddad').textContent!.includes('Nadia Rahman'));
  expect(find('button', 'New person')).toBeUndefined();
  const asked = (part: string) =>
    server.seen.some((one) => one.operation === 'GET /people' && one.query.includes(part));
  await pressOn('radio', 'Manager');
  await until(() => asked('role=manager'));
  await write(/Name, email or position/, 'layla');
  await until(() => asked('q=layla'));
});

it('lets finance and administrators look at the people of the shared company', async () => {
  await open('admin');
  await openRow('Layla Mansour');
  expect(seen('People of the shared company can be looked at, not changed.')).toBe(true);
  expect(seen('layla.mansour@seventhdune.example')).toBe(true);
  expect(find('button', 'Save')).toBeUndefined();
});

it('asks who takes over the people of somebody who is switched off', async () => {
  const [, , nadia, khalid] = await company();
  const server = await open('admin', {
    [put]: ({ body }) =>
      (body as Schema<'PersonUpdate'>).reportsTo
        ? { ...nadia, active: false, version: 5 }
        : refusal('manager_needed', 409, { details: { count: 1 } }),
  });
  await openRow('Nadia Rahman');
  await pressOn('switch', 'May sign in');
  await pressOn('button', 'Save');
  await until(() => find('combobox', '1 person reports to Nadia. Who takes over?') !== undefined);
  await pressOn('combobox', /Who takes over/);
  expect(find('option', /Nadia Rahman/)).toBeUndefined();
  await pressOn('option', /Khalid Nasser/);
  await pressOn('button', 'Save');
  await until(() => find('button', 'Save') === undefined);
  const sent = server.seen.filter((one) => one.operation === put);
  expect(sent).toHaveLength(2);
  expect(sent[1]).toMatchObject({
    path: `/people/${nadia.id}`,
    body: { active: false, version: 4, reportsTo: khalid.id, name: nadia.name },
  });
  // The bank account stays as it is when nobody writes a new one.
  expect(sent[1]!.body).not.toHaveProperty('iban');
});

it('says in the field what the server did not like', async () => {
  await open('admin', { [put]: () => refusal('email_taken', 409) });
  await openRow('Sara Haddad');
  await write('Email', 'layla.mansour@seventhdune.example');
  await pressOn('button', 'Save');
  await until(() => seen('Somebody else has this email.'));
  await write('Email', 'sara.h@seventhdune.example');
  expect(seen('Somebody else has this email.')).toBe(false);
});

it('makes a new person and shows the first password once', async () => {
  const [, sara] = await company();
  const server = await open('admin', {
    'POST /people': ({ body }) =>
      ({
        person: { ...sara, name: (body as Schema<'NewPerson'>).name },
        password: 'dune-4821-kite',
      }) as never,
  });
  await pressOn('button', 'New person');
  await pressOn('button', 'Create');
  expect(document.body.textContent!.split('This is needed.')).toHaveLength(7);
  expect(server.seen.some((one) => one.operation === 'POST /people')).toBe(false);

  await write('Name in English', ' Mira Saleh ');
  await write('Name in Arabic', 'ميرا صالح');
  await write('Email', 'mira.saleh@seventhdune.example');
  await write('Position in English', 'Analyst');
  await write('Position in Arabic', 'محللة');
  await write('IBAN', 'ae07 0331 2345 6789 0123 456');
  await pressOn('combobox', 'Department');
  await act(async () => document.querySelector<HTMLElement>('[role=option]')!.click());
  await pressOn('button', 'Create');
  await until(() => seen('dune-4821-kite'));
  expect(seen('Mira Saleh can sign in now.')).toBe(true);
  expect(server.seen.find((one) => one.operation === 'POST /people')?.body).toMatchObject({
    name: { en: 'Mira Saleh', ar: 'ميرا صالح' },
    role: 'employee',
    grade: 'associate',
    managerId: null,
    iban: 'AE070331234567890123456',
  });
  await pressOn('button', 'Copy');
  await until(() => seen('Copied'));
});

it('is a list of names on the phone', async () => {
  screenOf(390);
  await open('finance');
  expect(find('button', /Layla Mansour.*Principal, Strategy/)).toBeDefined();
  expect(document.querySelector('[role=table]')).toBeNull();
});
