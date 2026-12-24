// Every page when the server is in a bad mood: nothing there yet, broken, refused, no network, slow. With the examples of the contract.
import { arrive, at, go, open, phone, says, wait, wide } from '../lib/browser.mjs';
import { lookAt } from '../lib/checks.mjs';
import { words } from '../lib/words.mjs';

const pages = [
  '/home',
  '/expenses',
  '/claims',
  '/approvals',
  '/cards',
  '/budgets',
  '/vat',
  '/payments',
  '/people',
  '/activity',
];
const id = '01a2a7ec-2200-7000-8000-000000000501';
const things = ['/expenses', '/claims', '/approvals', '/payments'].map((path) => `${path}/${id}`);

/** What the browser itself writes when an answer is not a good one, or when there is none. */
const refusals = [/Failed to load resource/, /ERR_|Failed to fetch/];

const run = (mood, lang) =>
  async function states({ browser, site, network, fake, people, problems, check }) {
    const t = words[lang];
    const person = await arrive(browser, { site, role: 'finance' });
    people.push(person);
    // Arabic on the phone, English on the wide screen: in each language all pages, in each size too.
    const screen = lang === 'ar' ? phone : wide;
    for (const path of mood === 'empty' ? pages : [...pages, ...things])
      await check(`${at(path, lang)} ${mood}`, async () => {
        fake.be('normal');
        const page = await open(person, {
          path: '/about',
          lang,
          screen,
          problems,
          expected: refusals,
        });
        try {
          if (mood === 'offline') {
            // A server that is silent behind the host is a server that wakes up. No network is something the browser knows.
            network.cut(true);
            await page.setOfflineMode(true);
          } else fake.be(mood);
          await go(page, at(path, lang));
          if (mood === 'broken') {
            await says(page, t.page.broken);
            fake.be('normal');
            await pressFirst(page, t.act.tryAgain);
            await page.waitForFunction(
              (sentence) => !document.body.innerText.includes(sentence),
              { timeout: 15_000, polling: 200 },
              t.page.broken,
            );
          }
          if (mood === 'offline') await says(page, t.page.offline.replace('.', ''));
          return await lookAt(page, lang);
        } finally {
          network.cut(false);
          await page.close();
        }
      });
  };

/** Several parts of a page can be broken, each with its own button. */
async function pressFirst(page, name) {
  for (;;) {
    const pressed = await page.evaluate((wanted) => {
      const button = [...document.querySelectorAll('button')].find(
        (one) => one.getAttribute('aria-label') === wanted && !one.disabled,
      );
      button?.click();
      return Boolean(button);
    }, name);
    if (!pressed) return;
    await wait(400);
  }
}

async function slow({ browser, site, fake, people, problems, check }) {
  const t = words.en;
  const person = await arrive(browser, { site, role: 'employee' });
  people.push(person);
  await check('a slow server: grey bones first, then the page', async () => {
    fake.be('normal');
    const page = await open(person, { path: '/about', problems });
    fake.be('slow');
    await go(page, '/expenses');
    await page.waitForSelector(`[role=status][aria-label="${t.page.loading}"]`, { timeout: 3_000 });
    return lookAt(page, 'en');
  });
  await check('a server that sleeps says so after four seconds', async () => {
    const page = await open(person, { path: '/home', problems });
    await says(page, t.page.waking, { timeout: 8_000 });
    await says(page, t.nav.expenses);
  });
}

export const states = [
  ...['empty', 'broken', 'offline'].flatMap((mood) =>
    ['en', 'ar'].map((lang) => ({
      name: `states ${mood} ${lang}`,
      server: 'fake',
      run: run(mood, lang),
    })),
  ),
  { name: 'states refused en', server: 'fake', run: run('refused', 'en') },
  { name: 'states slow', server: 'fake', run: slow },
];
