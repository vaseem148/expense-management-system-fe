// Everything can be done without a mouse: a way past the navigation, the short keys, and a focus that can always be seen.
import { arrive, arrived, open, says } from '../lib/browser.mjs';
import { lookAt, settled } from '../lib/checks.mjs';
import { words } from '../lib/words.mjs';

const t = words.en;

/** What has the focus, and whether somebody can see that it has. */
const focused = (page) =>
  page.evaluate(() => {
    const one = document.activeElement;
    if (!one || one === document.body) return null;
    const box = one.getBoundingClientRect();
    const style = getComputedStyle(one);
    // Fields show it with a stronger border of the box around them.
    const ring = parseFloat(style.outlineWidth) > 0 || /^(INPUT|TEXTAREA)$/.test(one.tagName);
    return {
      name: one.getAttribute('aria-label') ?? one.innerText?.trim() ?? '',
      role: one.getAttribute('role') ?? one.tagName.toLowerCase(),
      seen: box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight,
      ring,
    };
  });

async function moving({ browser, site, people, problems, check }) {
  const person = await arrive(browser, { site, role: 'manager' });
  people.push(person);
  const page = await open(person, { path: '/home', problems });
  await settled(page);
  const atTitle = () => page.evaluate(() => document.activeElement?.id === 'content');
  await check('a page begins at its title, not at the navigation', async () =>
    (await atTitle()) ? [] : [`the focus is on "${(await focused(page))?.name}"`],
  );
  await check('Tab goes through the page, and one always sees where it is', async () => {
    const lost = [];
    const names = new Set();
    // Once around: after the last thing of the page the browser itself has the focus, then it begins again at the top.
    for (let step = 0; step < 60 && !names.has(t.nav.skip); step++) {
      await page.keyboard.press('Tab');
      const now = await focused(page);
      if (!now) continue;
      names.add(now.name);
      if (!now.seen) lost.push(`${now.role} "${now.name}" has the focus and cannot be seen`);
      else if (!now.ring)
        lost.push(`${now.role} "${now.name}" does not show that it has the focus`);
      if (!now.name) lost.push(`${now.role} has no name`);
    }
    if (!names.has(t.nav.skip)) lost.push('nothing offers the way past the navigation');
    return [...new Set(lost)].slice(0, 6);
  });
  await check('the first thing at the top leads past the navigation', async () => {
    await page.keyboard.press('Enter');
    return (await atTitle()) ? [] : ['Enter does not lead to the title of the page'];
  });
  for (const [keys, path] of [
    ['ge', '/expenses'],
    ['gc', '/claims'],
    ['ga', '/approvals'],
    ['gb', '/budgets'],
    ['n', '/capture'],
    ['gh', '/home'],
  ])
    await check(`the keys ${keys.toUpperCase().split('').join(' ')} lead to ${path}`, async () => {
      await page.evaluate(() => document.activeElement?.blur());
      for (const key of keys) await page.keyboard.press(key);
      await arrived(page, path);
      const title = await page
        .waitForFunction(() => document.activeElement?.id === 'content', { timeout: 5_000 })
        .catch(() => null);
      return title ? [] : ['the focus does not follow to the title of the page'];
    });
  await check('? shows the list of all keys, and Esc closes it', async () => {
    await page.keyboard.press('?');
    await says(page, t.keys.goTo(t.nav.approvals));
    const wrong = await lookAt(page, 'en');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[role=dialog]'), { timeout: 5_000 });
    return wrong;
  });
  await check('Esc closes what lies over the page, and the focus goes back', async () => {
    const menu = await page.waitForSelector('[aria-expanded=false]');
    await menu.focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('[role=menu]');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[role=menu]'), { timeout: 5_000 });
    return (await menu.evaluate((one) => one === document.activeElement))
      ? []
      : [`the focus is on "${(await focused(page))?.name}"`];
  });
}

export const keyboard = [
  { name: 'keyboard', server: 'real', run: Object.assign(moving, { examplesWillDo: true }) },
];
