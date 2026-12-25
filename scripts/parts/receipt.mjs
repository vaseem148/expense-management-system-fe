// A receipt on its whole way, as a visitor goes it: a sample, the strip that prints, the claim, the answer of a manager who decides by
// himself after about half a minute, and the money. Only with the real server: the examples of the contract remember nothing.
import {
  arrive,
  named,
  open,
  phone,
  press,
  says,
  textOf,
  wait,
  wide,
  write,
} from '../lib/browser.mjs';
import { lookAt } from '../lib/checks.mjs';
import { addToClaim, takeSample } from '../lib/receipts.mjs';
import { words } from '../lib/words.mjs';

/** Asks until the claim is in one of these states. */
export async function becomes({ ask }, id, states, seconds) {
  for (const end = Date.now() + seconds * 1000; ; await wait(1_000)) {
    const claim = await ask('GET', `/claims/${id}`);
    if (states.includes(claim.state)) return claim;
    if (Date.now() > end)
      throw new Error(
        `after ${seconds} seconds the claim is still "${claim.state}", not "${states.join('" or "')}"`,
      );
  }
}

const shown = ({ amount }) => (amount / 100).toFixed(2);

/** Tea with a client in a claim of its own: once it says who was there, nothing is left to complain about, so it goes through at once. */
const clean = (lang, { untilPaid }) =>
  async function receiptWithoutAWarning({ browser, site, people, problems, check }) {
    const t = words[lang];
    const person = await arrive(browser, { site, role: 'employee' });
    people.push(person);
    const title = { en: 'Tea with the client', ar: 'شاي مع العميل' }[lang];
    const guest = { en: 'One guest from Palm Retail', ar: 'ضيف من شركة العميل' }[lang];
    const { id } = await person.ask('POST', '/claims', { title, expenseIds: [] });
    const page = await open(person, { path: `/claims/${id}`, lang, screen: phone, problems });
    let claim;
    await check('a sample is read, and its strip prints, within ten seconds', async () => {
      const into = `?claim=${id}&title=${encodeURIComponent(title)}`;
      const seconds = await takeSample(page, person, lang, 'karak', into);
      const wrong = await lookAt(page, lang);
      return seconds > 10 ? [...wrong, `it took ${seconds.toFixed(1)} seconds`] : wrong;
    });
    await check(
      'the end of the strip names what is still open, until it is filled in',
      async () => {
        await says(page, t.stillOpen(['purpose', 'attendees', 'units']));
        await write(page, t.capture.purpose, title);
        await write(page, t.capture.people, '2');
        await write(page, t.capture.attendees, guest);
        await says(page, t.capture.toCheck(0));
        return lookAt(page, lang);
      },
    );
    await check('what the strip says is what is saved', async () => {
      const strip = await textOf(page);
      const expense = await addToClaim(page, person, lang);
      return [
        ...(strip.includes(shown(expense.amount)) ? [] : ['the strip said another amount']),
        ...(strip.includes(t.day(expense.spentOn)) ? [] : ['the strip said another day']),
        ...(expense.purpose === title ? [] : [`its purpose is "${expense.purpose}"`]),
        ...(expense.attendees === guest ? [] : [`the guest is "${expense.attendees}"`]),
        ...(expense.units === 2 ? [] : [`there were ${expense.units} people`]),
        ...(expense.claim?.id === id ? [] : ['it is in another claim']),
      ];
    });
    await check('the claim is sent in with one press', async () => {
      claim = await person.ask('GET', `/claims/${id}`);
      await press(page, t.claim.submit(claim.total));
      const { number } = await becomes(person, id, ['submitted'], 10);
      await says(page, t.claim.demoAnswers('submitted'));
      return [...(number ? [] : ['it has no number']), ...(await lookAt(page, lang))];
    });
    await check('the manager approves by himself, and the open page shows it', async () => {
      await becomes(person, id, ['approved', 'in_payment'], 75);
      await says(page, t.claim.onItsWay);
      return lookAt(page, lang);
    });
    if (!untilPaid) return;
    await check('the money goes out, and the open page has the stamp', async () => {
      const { payment } = await becomes(person, id, ['paid'], 300);
      await says(page, t.stamp.paid);
      return [
        ...(payment?.paidOn ? [] : ['the claim does not know when it was paid']),
        ...(await lookAt(page, lang)),
      ];
    });
  };

/**
 * Lunch with clients above the limit, paid with the company card, into the draft that is there already. Whatever a rule wants a word about gets
 * one; the manager still asks once by himself, gets an answer and is content.
 */
async function question({ browser, site, people, problems, check }) {
  const t = words.en;
  const why = 'The client chose the place.';
  const answer = 'Two guests and me, we planned the next quarter.';
  const person = await arrive(browser, { site, role: 'employee' });
  people.push(person);
  const page = await open(person, { path: '/home', screen: wide, problems });
  let id;
  await check('the strip knows that the company card has paid, and one press says so', async () => {
    await takeSample(page, person, 'en', 'client-lunch');
    await says(page, t.capture.stopped(1));
    const wrong = await lookAt(page, 'en');
    await press(page, t.capture.wasCompanyCard);
    await page.waitForSelector(named('button', t.capture.add), { visible: true });
    const strip = await textOf(page);
    return [
      ...wrong,
      ...(strip.includes(t.paidWith.own_money) ? ['the strip still says own money'] : []),
      ...(await lookAt(page, 'en')),
    ];
  });
  await check(
    'the strip asks who was there, and says what the lunch is above the limit',
    async () => {
      await write(page, t.capture.people, '3');
      await write(page, t.capture.attendees, 'Two people from Palm Retail');
      await write(page, t.capture.purpose, 'Planning the next quarter');
      await write(page, t.capture.sayWhy, why);
      // The strip asks the rules again when the person has paused.
      await wait(1_500);
      const strip = await textOf(page);
      const wrong = await lookAt(page, 'en');
      const expense = await addToClaim(page, person, 'en');
      id = expense.claim?.id;
      const warning = expense.findings.find(({ severity }) => severity === 'warn');
      if (!warning) return [...wrong, 'the server has nothing against it'];
      const { title } = t.finding(warning, { category: null, merchant: expense.merchant });
      return [
        ...wrong,
        ...(strip.includes(title) ? [] : [`the strip did not say "${title}"`]),
        ...(expense.justification === why ? [] : [`the reason is "${expense.justification}"`]),
        ...(expense.units === 3 ? [] : [`there were ${expense.units} people`]),
        ...(expense.paidWith === 'company_card' ? [] : ['it is claimed as own money']),
      ];
    },
  );
  await check(
    'the claim says what else stands in the way, and one sentence clears it',
    async () => {
      const wrong = await lookAt(page, 'en');
      // Every "Say why" is one more; the first is always the next.
      for (let round = 0; round < 6; round++) {
        const { expenses } = await person.ask('GET', `/claims/${id}`);
        const silent = expenses
          .filter(({ justification }) => !justification)
          .flatMap(({ findings }) => findings)
          .find(({ severity }) => severity === 'warn');
        if (!silent) return wrong;
        if (round === 0) await says(page, t.claim.inTheWay);
        await press(page, t.findingButton(silent));
        await write(page, t.capture.sayWhy, why);
        await press(page, t.act.save);
        await wait(1_500);
      }
      return [...wrong, 'after six sentences it still wants a word'];
    },
  );
  await check('the manager sends it back with a question, and the open page shows it', async () => {
    const { total } = await person.ask('GET', `/claims/${id}`);
    await press(page, t.claim.submit(total));
    const { history } = await becomes(person, id, ['changes_requested'], 75);
    const asked = history.findLast(({ kind }) => kind === 'changes_requested');
    await says(page, t.claim.asked(asked.by?.name ?? null));
    await says(page, asked.text);
    return lookAt(page, 'en');
  });
  await check('an answer is enough: the second time it is approved', async () => {
    await write(page, t.claim.yourAnswer, answer);
    await press(page, t.claim.submitAgain);
    const { history } = await becomes(person, id, ['approved', 'in_payment'], 75);
    await says(page, t.claim.onItsWay);
    return [
      ...(history.some(({ text }) => text === answer) ? [] : ['the answer is not in the history']),
      ...(await lookAt(page, 'en')),
    ];
  });
}

export const receipt = [
  { name: 'receipt on a phone', server: 'real', run: clean('en', { untilPaid: true }) },
  { name: 'receipt in Arabic', server: 'real', run: clean('ar', { untilPaid: false }) },
  { name: 'receipt with a question', server: 'real', run: question },
];
