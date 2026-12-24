// Every page of every role, in both languages, on a phone and on a wide screen, light and dark.
import { arrive, at, go, open, phone, says, wide } from '../lib/browser.mjs';
import { access, lookAt, settled } from '../lib/checks.mjs';
import { places, words } from '../lib/words.mjs';

const everybody = [
  '/home',
  '/capture',
  '/expenses',
  '/expenses/:expense',
  '/claims',
  '/claims/:claim',
  '/cards',
  '/rules',
  '/more',
  '/settings',
  '/about',
];
const deciding = ['/approvals', '/approvals/:approval', '/budgets', '/budgets/:department'];
const company = ['/vat', '/payments', '/payments/:payment', '/people', '/activity'];
const pagesOf = {
  employee: everybody,
  manager: [...everybody, ...deciding],
  finance: [...everybody, ...deciding, ...company],
  admin: [...everybody, ...deciding, ...company],
};

/** The addresses with a real thing in them: the first that this person sees in the list. */
async function addresses({ ask, role }) {
  const first = async (path) => (await ask('GET', path)).items[0]?.id;
  const things = {
    ':expense': () => first('/expenses?limit=1'),
    ':claim': () => first('/claims?limit=1'),
    ':approval': async () => {
      const { items } = await ask('GET', '/approvals?limit=50');
      return (items.find((one) => !one.clean) ?? items[0])?.claim.id;
    },
    ':department': async () => (await ask('GET', '/reference')).departments[0].id,
    ':payment': () => first('/payments?limit=1'),
  };
  const found = [];
  for (const path of pagesOf[role]) {
    const [thing] = path.match(/:\w+/) ?? [];
    const id = thing ? await things[thing]() : '';
    // Administrators may look at approvals, but nothing waits for them there.
    if (thing === ':approval' && !id && role === 'admin') continue;
    if (thing && !id) throw new Error(`${role} has nothing to open at ${path}`);
    found.push(thing ? path.replace(thing, id) : path);
  }
  return found;
}

/** The address of a page is the page: it must not change by itself. */
const stays = (page, path) => {
  const now = new URL(page.url()).pathname;
  return now === path ? [] : [`the address has become ${now}`];
};

const run = (role, lang) =>
  async function pagesOfRole({ browser, site, people, problems, check }) {
    const person = await arrive(browser, { site, role });
    people.push(person);
    const paths = await addresses(person);
    for (const screen of [wide, phone]) {
      const page = await open(person, { lang, screen, problems });
      for (const path of paths)
        await check(`${at(path, lang)} at ${screen.width}`, async () => {
          await go(page, at(path, lang));
          return [...(await lookAt(page, lang)), ...stays(page, at(path, lang))];
        });
      if (screen === wide)
        for (const [place, { may }] of Object.entries(places))
          if (!may.includes(role))
            await check(`${at(`/${place}`, lang)} is not for ${role}`, async () => {
              await go(page, at(`/${place}`, lang));
              await says(page, words[lang].page.notAllowed(may));
              return [...(await lookAt(page, lang)), ...stays(page, at(`/${place}`, lang))];
            });
      await page.close();
      // What changes in the dark are the colours: everything else was looked at already.
      const dark = await open(person, { lang, screen, problems, theme: 'dark' });
      for (const path of paths)
        await check(`${at(path, lang)} at ${screen.width} in the dark`, async () => {
          await go(dark, at(path, lang));
          await settled(dark);
          return access(dark);
        });
      await dark.close();
    }
  };

export const pages = ['employee', 'manager', 'finance', 'admin'].flatMap((role) =>
  ['en', 'ar'].map((lang) => ({
    name: `pages ${role} ${lang}`,
    server: 'real',
    run: Object.assign(run(role, lang), { examplesWillDo: true }),
  })),
);
