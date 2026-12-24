import { act } from 'react';

import { fakeApi } from '@/test/fakeApi';
import { showPage } from '@/test/page';
import { priya, problem } from '@/test/server';
import { clear, press } from '@/test/web';
import { useSession } from '@/api/session';
import type { Me } from '@/api/types';
import type { Capture } from '@/outbox/capture';
import { useOutbox } from '@/outbox/outbox';

import { AboutScreen } from './AboutScreen';
import { SessionOver } from './SessionOver';
import { SettingsScreen } from './SettingsScreen';
import { SignInScreen } from './SignInScreen';

const moved: string[] = [];
jest.mock('expo-router', () => ({
  router: {
    push: (path: string) => moved.push(path),
    replace: (path: string) => moved.push(path),
    canGoBack: () => false,
  },
  usePathname: () => '/',
}));

/** Somebody with an account of their own, as in a real company. */
const hana: Me = { ...priya, demo: null };
const wrong = 'Email or password is not right.';

/** So many receipts are on this device and not on the server yet. */
const wait = (receipts: number) =>
  useOutbox.setState({ items: Array.from({ length: receipts }, () => ({}) as Capture) });

beforeEach(() => {
  moved.length = 0;
  localStorage.clear();
  wait(0);
});
afterEach(clear);

const signIns = (server: ReturnType<typeof fakeApi>) =>
  server.seen.filter((one) => one.operation === 'POST /auth/sign-in');

describe('signing in', () => {
  it('says what is missing and puts the focus there, without asking the server', async () => {
    const server = fakeApi().install();
    const page = await showPage(<SignInScreen />);
    await page.press('Sign in');
    expect(page.text()).toContain('Write your email.');
    expect(document.activeElement).toBe(page.field('Email'));
    await page.write('Email', 'hana');
    expect(page.text()).toContain('This does not look like an email.');
    await page.write('Email', 'hana@seventhdune.example');
    await page.press('Sign in');
    expect(page.text()).toContain('Write your password.');
    expect(document.activeElement).toBe(page.field('Password'));
    expect(signIns(server)).toHaveLength(0);
  });

  it('does not say which of the two was wrong, and keeps the email', async () => {
    fakeApi({
      replies: { 'POST /auth/sign-in': () => problem(401, 'wrong_credentials') },
    }).install();
    const page = await showPage(<SignInScreen />);
    await page.write('Email', 'hana@seventhdune.example');
    await page.write('Password', 'not this one');
    await press('Enter', page.field('Password'));
    await page.until(() => page.text().includes(wrong));
    expect(page.field('Email').value).toBe('hana@seventhdune.example');
    expect(useSession.getState().phase).toBe('out');
  });

  it('asks once, however often somebody presses', async () => {
    const server = fakeApi({ mood: 'slow', delay: 60 }).install();
    const page = await showPage(<SignInScreen />);
    await page.write('Email', ' hana@seventhdune.example ');
    await page.write('Password', 'a-long-password-of-hana');
    const button = page.button('Sign in');
    await page.press('Sign in');
    button.click();
    await press('Enter', page.field('Password'));
    await page.until(() => useSession.getState().phase === 'in');
    expect(signIns(server).map((one) => one.body)).toEqual([
      { email: 'hana@seventhdune.example', password: 'a-long-password-of-hana', client: 'web' },
    ]);
  });

  it('opens a door of the demo, and says so when it stays shut', async () => {
    const server = fakeApi({
      replies: { 'POST /auth/demo': () => problem(429, 'too_many_requests', { seconds: 240 }) },
    }).install();
    const page = await showPage(<SignInScreen />);
    await page.press('Finance');
    await page.until(() => page.text().includes('Too many tries. Wait 4 minutes, then try again.'));
    expect(server.seen.map((one) => one.body)).toEqual([{ role: 'finance', client: 'web' }]);
    expect(moved).toEqual([]);
  });
});

describe('the session is over', () => {
  it('lets somebody with a password go on where they were', async () => {
    fakeApi().install();
    const page = await showPage(<SessionOver />, hana);
    expect(page.text()).toContain('Sign in again, and you are back on this page.');
    expect(page.field('Email').value).toBe(hana.person.email);
    await page.write('Password', 'a-long-password-of-hana');
    await page.press('Sign in');
    await page.until(() => useSession.getState().phase === 'in');
    expect(moved).toEqual([]);
  });

  it('offers a visitor a new visit in the same role', async () => {
    const server = fakeApi().install();
    const over = { ...priya, demo: { endsAt: new Date(Date.now() - 60_000).toISOString() } };
    const page = await showPage(<SessionOver />, over);
    expect(page.text()).toContain('Your visit is over');
    await page.press('Start a new visit');
    await page.until(() => moved.length > 0);
    expect(moved).toEqual(['/home']);
    expect(server.seen[0]).toMatchObject({ body: { role: 'employee', client: 'web' } });
  });
});

describe('settings', () => {
  it('offers a password only to somebody who has one', async () => {
    fakeApi({ role: 'employee' }).install();
    let page = await showPage(<SettingsScreen />, priya);
    expect(page.has('Change the password')).toBe(false);
    page = await showPage(<SettingsScreen />, hana);
    await page.press('Change the password');
    await page.write('Your password now', 'a-long-password-of-hana');
    await page.write('The new one', 'too short');
    await page.press('Save');
    expect(page.text()).toContain('At least 12 characters.');
    await page.write('The new one', 'an-even-longer-password');
    await page.press('Save');
    await page.until(() => page.text().includes('Password changed.'));
  });

  it('asks before it signs somebody out who still has receipts on this device, and works without a database', async () => {
    fakeApi({ role: 'employee' }).install();
    wait(2);
    const page = await showPage(<SettingsScreen />, priya);
    await page.press('Sign out');
    expect(page.text()).toContain('2 receipts are only on this device. Signing out deletes them.');
    await page.press('Stay');
    expect(useSession.getState().phase).toBe('in');
    await act(async () => wait(0));
    await page.press('Sign out');
    await page.until(() => useSession.getState().phase === 'out');
  });
});

describe('about the demo', () => {
  const config = (reading: string) => ({
    'GET /config': () => ({ version: '1.0.0', demoRoles: [], reading }),
  });

  it.each([
    ['claude', 'Claude reads the receipts here.'],
    ['rules', 'Our own reader does it here'],
  ])('says who reads the receipts here: %s', async (reading, sentence) => {
    fakeApi({ replies: config(reading) }).install();
    const page = await showPage(<AboutScreen />);
    await page.until(() => page.text().includes(sentence));
    expect(page.text()).not.toContain('Your visit');
  });

  it('tells a visitor when everything goes away, in Dubai time', async () => {
    fakeApi({ role: 'employee', replies: config('rules') }).install();
    const page = await showPage(<AboutScreen />, priya);
    expect(page.text()).toContain('Everything you do is deleted on 26 December at 12:10.');
  });
});
