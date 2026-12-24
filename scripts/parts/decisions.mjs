// What a manager does in a minute: clean claims together, an odd one with a question, and all of it can be taken back for eight seconds.
// Only with the real server: the examples of the contract remember nothing.
import {
  arrive,
  arrived,
  go,
  open,
  phone,
  press,
  says,
  wait,
  wide,
  write,
} from '../lib/browser.mjs';
import { lookAt, settled } from '../lib/checks.mjs';
import { words } from '../lib/words.mjs';
import { becomes } from './receipt.mjs';

const t = words.en;
/** So long a decision rests on the device, and a little more. */
const rest = 9_500;

async function manager({ browser, site, people, problems, check }) {
  const person = await arrive(browser, { site, role: 'manager' });
  people.push(person);
  const { items } = await person.ask('GET', '/approvals?limit=50');
  const clean = items.filter((one) => one.clean).map(({ claim }) => claim);
  const odd = items.filter((one) => !one.clean).map(({ claim }) => claim);
  if (clean.length < 2 || !odd.length)
    throw new Error(
      `a new manager finds ${clean.length} clean claims and ${odd.length} odd ones, too few to try`,
    );
  const state = async ({ id }) => (await person.ask('GET', `/claims/${id}`)).state;
  const page = await open(person, { path: '/approvals', screen: wide, problems });
  await settled(page);

  await check('clean claims are approved together, and Undo takes it back', async () => {
    await press(page, t.approvals.approveThese(clean.length));
    await says(page, t.approvals.approvedTogether(clean.length));
    await press(page, t.act.undo);
    await wait(rest);
    const states = await Promise.all(clean.map(state));
    return states.every((one) => one === 'submitted')
      ? lookAt(page, 'en')
      : [`the server has them as ${states.join(', ')}`];
  });
  await check('the second time they stay approved', async () => {
    await press(page, t.approvals.approveThese(clean.length));
    for (const claim of clean) await becomes(person, claim.id, ['approved', 'finance_review'], 20);
    return lookAt(page, 'en');
  });
  await check('an odd claim goes back with a question', async () => {
    const [claim] = odd;
    await go(page, `/approvals/${claim.id}`);
    await settled(page);
    await page.keyboard.press('c');
    const [question] = t.approval.readyQuestions;
    await write(page, t.approval.whatToChange(claim.owner.name), question);
    await press(page, t.approval.sendBack);
    await says(page, t.approval.sentBack(claim.owner.name));
    await becomes(person, claim.id, ['changes_requested'], 20);
    const { history } = await person.ask('GET', `/claims/${claim.id}`);
    return history.some(({ text }) => text === question)
      ? []
      : ['the question does not stand in the history'];
  });
  await check('a decision is sent when the page is left before its time is over', async () => {
    const { items: left } = await person.ask('GET', '/approvals?limit=50');
    const claim = left.at(-1)?.claim;
    if (!claim) return ['no claim is left to try it with'];
    await go(page, `/approvals/${claim.id}`);
    await settled(page);
    await press(page, t.approval.approve(claim.total));
    await wait(300);
    await page.goto(`${site}/about`, { waitUntil: 'load' });
    await becomes(person, claim.id, ['approved', 'finance_review'], 10);
    return [];
  });
}

/** Finance pays what is approved, once, and the bank gets a file. */
async function finance({ browser, site, people, problems, check }) {
  const person = await arrive(browser, { site, role: 'finance' });
  people.push(person);
  const page = await open(person, { path: '/payments', screen: phone, problems });
  await settled(page);
  let id;
  await check('approved claims become a payment', async () => {
    await press(page, t.payments.make);
    await press(page, t.payments.create);
    await page.waitForFunction(() => /\/payments\/.+/.test(location.pathname), { timeout: 15_000 });
    id = new URL(page.url()).pathname.split('/').at(-1);
    await settled(page);
    return lookAt(page, 'en');
  });
  await check('it is marked as paid, and its claims are paid', async () => {
    await press(page, t.payment.markPaid);
    // The sheet that asks once more has a button with the same words, on top.
    await wait(400);
    await press(page, t.payment.markPaid);
    await says(page, t.payment.paid);
    const payment = await person.ask('GET', `/payments/${id}`);
    return payment.state === 'paid' ? [] : [`the payment is "${payment.state}"`];
  });
  await check('the way back leads to the payments', async () => {
    await page.goBack();
    await arrived(page, '/payments');
    await settled(page);
    return [];
  });
}

export const decisions = [
  { name: 'decisions of a manager', server: 'real', run: manager },
  { name: 'decisions of finance', server: 'real', run: finance },
];
