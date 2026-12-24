// Impatient people: two quick reloads, two tabs, the button Back. The session has to live through all of it.
import { alive, arrive, arrived, open, press, says, wait } from '../lib/browser.mjs';
import { settled } from '../lib/checks.mjs';
import { words } from '../lib/words.mjs';

const t = words.en;

async function impatient({ browser, site, people, problems, check }) {
  const person = await arrive(browser, { site, role: 'employee' });
  people.push(person);
  const page = await open(person, { path: '/expenses', problems });
  await settled(page);
  const stays = async () => {
    const over = (await page.evaluate(() => document.body.innerText)).includes(t.session.over);
    return over || new URL(page.url()).pathname !== '/expenses' ? ['the session is gone'] : [];
  };
  // The page that is asked to begin again may be gone before it can answer.
  const again = () => page.evaluate(() => location.reload()).catch(() => {});
  // The dangerous moment is while the first page fetches a new token for the old one: the second still has the old one, or already not.
  for (const pause of [100, 300, 700])
    await check(`two reloads, the second ${pause} ms after the first`, async () => {
      page.expected = [/Failed to fetch|net::ERR_ABORTED|Load failed/];
      await again();
      await wait(pause);
      await again();
      await wait(1_500);
      await alive(page);
      await settled(page);
      page.expected = [];
      return stays();
    });
  await check('four tabs that open at the same moment', async () => {
    const others = await Promise.all(
      ['/home', '/claims', '/cards', '/rules'].map((path) => open(person, { path, problems })),
    );
    await wait(1_500);
    const lost = [];
    for (const other of others) {
      if ((await other.evaluate(() => document.body.innerText)).includes(t.session.over))
        lost.push(`${other.url()} is signed out`);
      await other.close();
    }
    return lost;
  });
  await check('Back and Forward of the browser', async () => {
    await press(page, t.nav.claims, 'link');
    await arrived(page, '/claims');
    await page.goBack();
    await arrived(page, '/expenses');
    await page.goForward();
    await arrived(page, '/claims');
    await settled(page);
    return [];
  });
  await check('signing out in one tab reaches the other', async () => {
    const other = await open(person, { path: '/settings', problems });
    await press(other, t.nav.signOut);
    await arrived(other, '/');
    await arrived(page, '/');
    await says(page, t.welcome.door.employee.title);
    return [];
  });
}

export const reload = [
  { name: 'reload', server: 'real', run: Object.assign(impatient, { examplesWillDo: true }) },
];
