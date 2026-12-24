import { act } from 'react';
import { Text } from 'react-native';

import type { Claim, Home, Schema } from '@/api/types';
import { sendDecisions, useDecisions } from '@/desk/decisions';
import { useCounts } from '@/frame/counts';
import { example, find, openPage, pressOn, seen, until, write, screenOf } from '@/test/desk';
import { clear, press } from '@/test/web';

import { ApprovalPanel } from './ApprovalPanel';
import { InboxList } from './InboxList';
import { useInbox } from './useInbox';

const gone: string[] = [];
jest.mock('@/frame/paths', () => ({
  go: (path: string) => mockGo(path),
  backTo: (path: string) => mockGo(path),
  link: (path: string) => ({ href: path, onPress: () => mockGo(path) }),
  usePath: () => '/approvals',
}));
const mockGo = (path: string) => void gone.push(path);

const priya = '01a2a7ec-2200-7000-8000-000000000501';
const actions = 'POST /claims/{id}/actions';

function List() {
  return <InboxList inbox={useInbox()} chosen={null} />;
}

beforeEach(() => {
  screenOf(1440);
  gone.length = 0;
  useDecisions.setState({ made: new Map(), stuck: 0 });
});
afterEach(async () => {
  await act(async () => sendDecisions());
  await clear();
});

it('approves the clean claims that are still chosen, together and with their versions', async () => {
  let clean: Schema<'Approval'>[] = [];
  const server = await openPage(<List />, 'manager', {
    'GET /approvals': async () => {
      const page = await example<Schema<'ApprovalPage'>>('/approvals', 'manager');
      const one = page.items.find((item) => item.clean)!;
      clean = ['a', 'b', 'c'].map((id, at) => ({
        ...one,
        claim: { ...one.claim, id, title: `Trip ${id}`, version: at + 1 },
      }));
      return { ...page, items: clean, total: 3 } as never;
    },
  });
  await until(() => seen('3 claims are clean'));
  await pressOn('checkbox', /Trip b/);
  await pressOn('button', 'Approve these 2');
  // It is only held for "Undo" so far.
  expect(server.seen.some((one) => one.operation === 'POST /approvals')).toBe(false);
  await act(async () => sendDecisions());
  expect(server.seen.find((one) => one.operation === 'POST /approvals')?.body).toEqual({
    claims: [
      { id: 'a', version: 1 },
      { id: 'c', version: 3 },
    ],
  });
});

it('decides with one key, goes on to the next claim, and "Undo" brings it back unsent', async () => {
  // The list stands beside the claim, as on a wide screen: without it nobody knows the next one.
  const server = await openPage(
    <>
      <List />
      <ApprovalPanel id={priya} />
    </>,
    'manager',
  );
  await until(() => seen('Taxis to the airport') && find('button', /^Approve AED/) !== undefined);
  await press('a');
  await until(() => gone.length > 0);
  expect(gone[0]).toMatch(/^\/approvals\/01a2/);
  expect(gone[0]).not.toContain(priya);
  await pressOn('button', 'Undo');
  expect(gone.at(-1)).toBe(`/approvals/${priya}`);
  await act(async () => sendDecisions());
  expect(server.seen.some((one) => one.operation === actions)).toBe(false);
  expect(find('button', /^Approve AED/)).toBeDefined();
});

it('says the same number in the menu as on the page while a decision rests, and after it was sent', async () => {
  const Menu = () => <Text>{`waiting: ${useCounts().approvals}`}</Text>;
  await openPage(
    <>
      <ApprovalPanel id={priya} />
      <Menu />
    </>,
    'manager',
  );
  const { approvals } = await example<Home>('/home', 'manager');
  const waiting = approvals!.waiting.count;
  await until(() => seen(`waiting: ${waiting}`) && find('button', /^Approve AED/) !== undefined);
  await press('a');
  await until(() => seen(`waiting: ${waiting - 1}`));
  await act(async () => sendDecisions());
  expect(seen(`waiting: ${waiting - 1}`)).toBe(true);
});

it('asks for one sentence before a claim goes back, and sends that sentence', async () => {
  const server = await openPage(<ApprovalPanel id={priya} />, 'manager');
  await until(() => find('button', /^Approve AED/) !== undefined);
  await press('c');
  await pressOn('button', 'Send back');
  expect(seen('One sentence is needed.')).toBe(true);
  await pressOn('button', 'Who was at the table?');
  await write(/What should Priya change/, 'Who was at the table? Names please');
  await pressOn('button', 'Send back');
  await act(async () => sendDecisions());
  const sent = server.seen.filter((one) => one.operation === actions);
  expect(sent.map((one) => one.body)).toEqual([
    {
      action: 'request_changes',
      reason: 'Who was at the table? Names please',
      version: expect.any(Number),
    },
  ]);
});

it('says who was quicker, and then there is nothing left to press', async () => {
  await openPage(<ApprovalPanel id={priya} />, 'manager', {
    'GET /claims/{id}': async () => {
      const claim = await example<Claim>(`/claims/${priya}`, 'manager');
      const entry = {
        id: 'later',
        kind: 'manager_approved' as const,
        at: '2026-12-24T10:02:00Z',
        by: { id: 'sara', name: { en: 'Sara Khan', ar: 'سارة خان' }, departmentId: 'd' },
        text: '',
      };
      return {
        ...claim,
        state: 'approved',
        actions: [],
        waitingFor: null,
        history: [...claim.history, entry],
      } as never;
    },
  });
  await until(() => seen('Sara Khan approved this at 14:02.'));
  expect(find('button', /^Approve AED/)).toBeUndefined();
});
