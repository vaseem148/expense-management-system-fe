// A receipt on its whole way, as a visitor goes it: a sample, the strip that prints, the claim, and the answer of a manager who decides
// by himself after about half a minute. Only with the real server: the examples of the contract remember nothing.
import { arrive, open, phone, press, says, textOf, wait, wide, write } from '../lib/browser.mjs';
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

const same = (what, is, wanted) => (is === wanted ? [] : [`${what} is ${is}, not ${wanted}`]);

/** Tea and a snack: nothing to complain about, so it goes through at once. */
const clean = (lang, screen) =>
  async function receiptWithoutAWarning({ browser, site, people, problems, check }) {
    const t = words[lang];
    const person = await arrive(browser, { site, role: 'employee' });
    people.push(person);
    const page = await open(person, { path: '/home', lang, screen, problems });
    let expense;
    let claim;
    await check('a sample is read, and its strip prints, within ten seconds', async () => {
      const seconds = await takeSample(page, person, lang, 'karak');
      const wrong = await lookAt(page, lang);
      return seconds > 10 ? [...wrong, `it took ${seconds.toFixed(1)} seconds`] : wrong;
    });
    await check('what the strip says is what is saved', async () => {
      const strip = await textOf(page);
      expense = await addToClaim(page, person, lang);
      const amount = (expense.amount.amount / 100).toFixed(2);
      return [
        ...(strip.includes(amount) ? [] : [`the strip did not say ${amount}`]),
        ...(expense.claim ? [] : ['the expense is in no claim']),
      ];
    });
    await check('the claim is sent in with one press', async () => {
      claim = await person.ask('GET', `/claims/${expense.claim.id}`);
      await press(page, t.claim.submit(claim.total));
      const sent = await becomes(person, claim.id, ['submitted'], 10);
      await says(page, t.claim.demoAnswers('submitted'));
      return [...same('its number', Boolean(sent.number), true), ...(await lookAt(page, lang))];
    });
    await check('the manager approves by himself, and the open page shows it', async () => {
      await becomes(person, claim.id, ['approved', 'finance_review'], 75);
      await says(page, t.claim.onItsWay, { timeout: 15_000 });
      return lookAt(page, lang);
    });
  };

/** Lunch with clients: a rule wants a word about it. The manager asks once more by himself, gets an answer and is content. */
async function question({ browser, site, people, problems, check }) {
  const t = words.en;
  const person = await arrive(browser, { site, role: 'employee' });
  people.push(person);
  const page = await open(person, { path: '/home', screen: wide, problems });
  let expense;
  let claim;
  await check('a lunch with clients has a warning on its strip', async () => {
    await takeSample(page, person, 'en', 'client-lunch');
    await says(page, t.severity.warn);
    return lookAt(page, 'en');
  });
  await check('the claim says what stands in the way, and one sentence clears it', async () => {
    expense = await addToClaim(page, person, 'en');
    const warning = expense.findings.find(({ severity }) => severity === 'warn');
    if (!warning) return ['the server has no warning about it'];
    await says(page, t.claim.inTheWay);
    await says(page, t.claim.sayWhyFirst(expense.merchant));
    const wrong = await lookAt(page, 'en');
    await press(page, t.findingButton(warning));
    await write(
      page,
      t.capture.sayWhy,
      'Lunch after the workshop with two people from Palm Retail.',
    );
    await press(page, t.act.save);
    await gone(page, t.claim.inTheWay);
    return [...wrong, ...(await lookAt(page, 'en'))];
  });
  await check('the manager sends it back with a question, and the open page shows it', async () => {
    claim = await person.ask('GET', `/claims/${expense.claim.id}`);
    await press(page, t.claim.submit(claim.total));
    claim = await becomes(person, claim.id, ['changes_requested'], 75);
    const asked = claim.history.findLast(({ kind }) => kind === 'changes_requested');
    await says(page, t.claim.asked(asked.by?.name ?? null));
    await says(page, asked.text);
    return lookAt(page, 'en');
  });
  await check('an answer is enough: the second time it is approved', async () => {
    await write(page, t.claim.yourAnswer, 'Two guests and me, we planned the next quarter.');
    await press(page, t.claim.submitAgain);
    claim = await becomes(person, claim.id, ['approved', 'finance_review'], 75);
    await says(
      page,
      claim.state === 'approved' ? t.claim.onItsWay : t.claim.demoAnswers(claim.state),
    );
    return [
      ...(claim.history.some((one) => one.text?.includes('next quarter'))
        ? []
        : ['the answer does not stand in the history']),
      ...(await lookAt(page, 'en')),
    ];
  });
}

/** Waits until something is no longer said. */
async function gone(page, text) {
  await page
    .waitForFunction((said) => !document.body.innerText.includes(said), { timeout: 15_000 }, text)
    .catch(() => {
      throw new Error(`"${text}" does not go away`);
    });
}

export const receipt = [
  { name: 'receipt on a phone', server: 'real', run: clean('en', phone) },
  { name: 'receipt in Arabic', server: 'real', run: clean('ar', phone) },
  { name: 'receipt with a question', server: 'real', run: question },
];
