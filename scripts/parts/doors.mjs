// Somebody comes in, in each of the four roles and in both languages, looks who they are and leaves again.
import { arrive, arrived, at, open, phone, press, says, wide } from '../lib/browser.mjs';
import { lookAt, spoken } from '../lib/checks.mjs';
import { words } from '../lib/words.mjs';

const roles = ['employee', 'manager', 'finance', 'admin'];

const run = (lang) =>
  async function doors({ browser, site, people, problems, check }) {
    const t = words[lang];
    for (const [index, role] of roles.entries()) {
      const screen = index % 2 ? phone : wide;
      const person = await arrive(browser, { site });
      people.push(person);
      let page;
      await check(`the first page before ${role}`, async () => {
        page = await open(person, { path: '/', lang, screen, problems });
        return lookAt(page, lang);
      });
      await check(`the door "${t.role[role]}"`, async () => {
        const { title, text } = t.welcome.door[role];
        await press(page, `${title}. ${text}`);
        await arrived(page, at('/home', lang));
        return lookAt(page, lang);
      });
      await check(`${role} signs out`, async () => {
        await page.goto(site + at('/settings', lang), { waitUntil: 'load' });
        await press(page, t.nav.signOut);
        await arrived(page, at('/', lang));
        await says(page, t.welcome.headline.split('\n')[0]);
        // Nothing of this person stays in the browser.
        const left = await page.evaluate(() => localStorage.getItem('masroof.me'));
        return left ? ['the browser still remembers who was here'] : [];
      });
    }
  };

/** The device wants Arabic (see launch). The address decides all the same, and the switch keeps the page. */
async function language({ browser, site, people, problems, check }) {
  const person = await arrive(browser, { site, role: 'employee' });
  people.push(person);
  const page = await open(person, { path: '/rules', problems });
  await check('English on a device that prefers Arabic', () => spoken(page, 'en'));
  await check('the switch opens the same page in Arabic', async () => {
    await page.goto(`${site}/settings`, { waitUntil: 'load' });
    await press(page, words.en.settings.arabic, 'radio');
    await arrived(page, '/ar/settings');
    await page.waitForSelector('h1');
    return spoken(page, 'ar');
  });
  await check('and back', async () => {
    await press(page, words.ar.settings.english, 'radio');
    await arrived(page, '/settings');
    await page.waitForSelector('h1');
    return spoken(page, 'en');
  });
}

const examplesWillDo = true;
export const doors = [
  { name: 'doors en', server: 'real', run: Object.assign(run('en'), { examplesWillDo }) },
  { name: 'doors ar', server: 'real', run: Object.assign(run('ar'), { examplesWillDo }) },
  { name: 'doors language', server: 'real', run: Object.assign(language, { examplesWillDo }) },
];
