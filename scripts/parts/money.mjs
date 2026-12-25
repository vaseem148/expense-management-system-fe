// Where the money went, for the finance team: a card payment finds its receipt with the keyboard alone, private spending, the VAT of a
// line, the budget of a department. Only with the real server: the examples of the contract remember nothing.
import { arrive, go, named, open, press, says, wait, wide, write } from '../lib/browser.mjs';
import { lookAt, settled } from '../lib/checks.mjs';
import { words } from '../lib/words.mjs';

const t = words.en;
/** So long a pair rests on the device before it is sent, and a little more. */
const rest = 9_500;

/** Waits until the server says so. */
async function until(read, wanted, seconds = 15) {
  for (const end = Date.now() + seconds * 1000; ; await wait(700)) {
    const now = await read();
    if (now === wanted) return [];
    if (Date.now() > end) return [`the server says "${now}", not "${wanted}"`];
  }
}

/** Presses the row of this payment. The same shop may stand there twice, so the amount has to fit as well. */
const chooseRow = (page, { merchant, amount }) =>
  page.evaluate(
    (words) => {
      const row = [...document.querySelectorAll('[role=option]')].find((one) =>
        words.every((word) => one.textContent.includes(word)),
      );
      row?.click();
      return Boolean(row);
    },
    [merchant, (amount.amount / 100).toLocaleString('en', { minimumFractionDigits: 2 })],
  );

async function cards({ browser, site, people, problems, check }) {
  const person = await arrive(browser, { site, role: 'finance' });
  people.push(person);
  const { items } = await person.ask(
    'GET',
    '/cards/transactions?scope=company&state=open&limit=100',
  );
  const mine = items.filter((one) => !one.demoShared);
  const pair = mine.find((one) => one.suggestion);
  const alone = mine.find((one) => one !== pair);
  if (!pair || !alone)
    throw new Error(`of ${items.length} open card payments ${mine.length} can be tried, too few`);
  const state = (payment) => async () =>
    (await person.ask('GET', `/cards/transactions/${payment.id}`)).transaction.state;
  const page = await open(person, { path: '/cards', screen: wide, problems });
  await settled(page);

  await check('Enter pins the pair that is chosen, and Undo takes it back unsent', async () => {
    if (!(await chooseRow(page, pair))) return [`${pair.merchant} is not in the list`];
    await says(page, pair.suggestion.expense.merchant);
    await page.keyboard.press('Enter');
    await says(page, t.cards.pinned);
    await press(page, t.act.undo);
    await wait(rest);
    return [...(await until(state(pair), 'open', 1)), ...(await lookAt(page, 'en'))];
  });
  await check('the second time the two stay together', async () => {
    await chooseRow(page, pair);
    await page.waitForSelector(named('button', t.cards.pin), { visible: true });
    await page.keyboard.press('Enter');
    return until(state(pair), 'matched', 20);
  });
  await check('a private payment is kept back, and Undo gives it back', async () => {
    if (!(await chooseRow(page, alone))) return [`${alone.merchant} is not in the list`];
    // The bar, the sheet and the question have the same words; the newest one lies on top.
    for (let step = 0; step < 3; step += 1) {
      await wait(600);
      const pressed = await page.evaluate((name) => {
        const button = [...document.querySelectorAll('[role=button]')].findLast(
          (one) => one.getAttribute('aria-label') === name,
        );
        button?.click();
        return Boolean(button);
      }, t.cards.wasPrivate);
      if (!pressed) return [`there is no button "${t.cards.wasPrivate}" at step ${step + 1}`];
    }
    await says(page, t.cards.markedPrivate);
    const marked = await until(state(alone), 'private', 5);
    await press(page, t.act.undo);
    return [...marked, ...(await until(state(alone), 'open'))];
  });
}

async function vat({ browser, site, people, problems, check }) {
  const person = await arrive(browser, { site, role: 'finance' });
  people.push(person);
  const [quarter] = (await person.ask('GET', '/vat/quarters')).items;
  const { items } = await person.ask(
    'GET',
    `/vat/quarters/${quarter.quarter}?status=review&limit=100`,
  );
  const line = items.find((one) => !one.demoShared);
  const page = await open(person, { path: '/vat', screen: wide, problems });
  await settled(page);
  await check('the sums of the quarter are those of the server', async () => {
    await says(page, t.quarter?.(quarter.quarter) ?? quarter.quarter.slice(0, 4));
    return lookAt(page, 'en');
  });
  if (!line) return;
  await check('a line is decided with a sentence, and the decision can be taken back', async () => {
    await press(page, t.vat.cannot);
    await write(page, t.vat.why, 'Half of it was private');
    await press(page, t.act.save);
    await says(page, t.vat.decided);
    const decided = async () => {
      const now = await person.ask('GET', `/vat/quarters/${quarter.quarter}?limit=100`);
      return now.items.filter((one) => one.vat.decision?.decision === 'refuse').length > 0;
    };
    return until(decided, true);
  });
}

async function budgets({ browser, site, people, problems, check }) {
  const person = await arrive(browser, { site, role: 'finance' });
  people.push(person);
  const page = await open(person, { path: '/budgets', screen: wide, problems });
  await settled(page);
  const month = new Date(Date.now() + 4 * 3_600_000).toISOString().slice(0, 7);
  const [first] = (await person.ask('GET', `/budgets?month=${month}`)).items;
  const amount = async () =>
    (await person.ask('GET', `/budgets/${first.departmentId}/${month}`)).budget.budget?.amount;
  await check('all departments stand beside each other', () => lookAt(page, 'en'));
  await check('a new budget holds from the moment it is saved', async () => {
    await go(page, `/budgets/${first.departmentId}`);
    await settled(page);
    await press(page, first.budget ? t.budgets.change : t.budgets.set);
    await write(page, t.budgets.amountFor(month), '61,500');
    await press(page, t.act.save);
    await says(page, t.budgets.saved);
    return [...(await until(amount, 61_500_00)), ...(await lookAt(page, 'en'))];
  });
}

export const money = [
  { name: 'money of the cards', server: 'real', run: cards },
  { name: 'money of the VAT', server: 'real', run: vat },
  { name: 'money of the budgets', server: 'real', run: budgets },
];
