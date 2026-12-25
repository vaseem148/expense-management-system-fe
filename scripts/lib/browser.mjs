// The Chrome or Edge that is already on this computer, and people in it. Shared by drive.mjs and screenshots.mjs.
import { existsSync } from 'node:fs';
import { launch as start } from 'puppeteer-core';

const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));

export function launch() {
  if (!chrome)
    throw new Error('No Chrome and no Edge here. Say where one is: CHROME=/path/to/chrome');
  return start({
    executablePath: chrome,
    // Arabic, so that a page is found out that follows the device instead of the address.
    args: ['--lang=ar', ...(process.env.CI ? ['--no-sandbox'] : [])],
  });
}

export const wait = (milliseconds) => new Promise((go) => setTimeout(go, milliseconds));

export const phone = { width: 390, height: 844 };
export const wide = { width: 1440, height: 900 };

/** The address of a page in a language: at('/claims', 'ar') is '/ar/claims'. */
export const at = (path, lang = 'en') => (lang === 'ar' ? `/ar${path === '/' ? '' : path}` : path);

let visitors = 0;

/**
 * Somebody with a browser profile of their own. With `role` they have come in through one of the four doors: `me` is who they are, and
 * `ask` talks to the server in their name, as a program does.
 */
export async function arrive(browser, { site, role }) {
  const context = await browser.createBrowserContext();
  // Every visitor comes from another address: the doors open only so many times an hour for each.
  visitors += 1;
  const address = `10.${process.pid % 250}.${Math.floor(visitors / 250)}.${visitors % 250}`;
  // What the server has told this person, by the language of the page. Not by page: an answer that the browser still has comes without a body.
  const given = { en: new Set(), ar: new Set() };
  const person = { context, site, role, address, given, me: null, ask: null };
  if (!role) return person;
  const page = await context.newPage();
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': address });
  // A small file of the same site, only to be allowed to write into its memory.
  await page.goto(`${site}/boot.css`);
  // The same request that the doors on the first page send. The cookie it brings belongs to this profile only.
  const { status, session } = await page.evaluate(async (as) => {
    const answer = await fetch('/api/auth/demo', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ role: as, client: 'web' }),
    });
    const given = await answer.json().catch(() => null);
    if (answer.ok) localStorage.setItem('masroof.me', JSON.stringify(given.me));
    return { status: answer.status, session: given };
  }, role);
  await page.close();
  if (status !== 200) throw new Error(`The door "${role}" was answered with ${status}`);
  person.me = session.me;
  person.ask = async (method, path, body) => {
    const answer = await fetch(`${site}/api${path}`, {
      method,
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        'x-forwarded-for': address,
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(method === 'POST' ? { 'idempotency-key': crypto.randomUUID() } : {}),
      },
      body: body && JSON.stringify(body),
    });
    if (!answer.ok) throw new Error(`${method} ${path}: ${answer.status} ${await answer.text()}`);
    return answer.status === 204 ? null : answer.json();
  };
  return person;
}

/**
 * A page in front of this person. Everything the browser writes into its console lands in `problems`, except what is `expected`: a refusal
 * that a check wants to see is written down there as well.
 */
export async function open(
  { context, site, address, given },
  {
    path = '/home',
    lang = 'en',
    theme = 'light',
    screen = wide,
    scale = 1,
    still = true,
    problems = [],
    expected = [],
  } = {},
) {
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(90_000);
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': address });
  const small = screen.width < 900;
  await page.setViewport({ ...screen, deviceScaleFactor: scale, isMobile: small, hasTouch: small });
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: still ? 'reduce' : 'no-preference' },
  ]);
  await page.goto(`${site}/boot.css`);
  await page.evaluate((look) => localStorage.setItem('masroof.theme', look), theme);
  page.expected = expected;
  page.given = given[lang];
  page.on('response', (answer) => void remember(page.given, answer, lang));
  const wrong = (text) => {
    if (!page.expected.some((pattern) => pattern.test(text)))
      problems.push(`${page.url()}: ${text}`);
  };
  page.on('pageerror', (error) => wrong(String(error?.stack ?? error)));
  page.on('console', (message) => {
    if (['error', 'warn', 'assert'].includes(message.type()))
      wrong(`${message.type()}: ${message.text()} ${message.location().url ?? ''}`);
  });
  await page.goto(site + at(path, lang), { waitUntil: 'load' });
  await alive(page);
  return page;
}

/** Titles, shops, purposes: everything the server says that people have written. Of a name in both languages only the one for this page. */
async function remember(given, answer, lang) {
  if (!/\/api\//.test(answer.url()) || !/json/.test(answer.headers()['content-type'])) return;
  const walk = (value) => {
    if (typeof value === 'string') given.add(plain(value).trim());
    else if (value?.en && value.ar) walk(value[lang]);
    else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  };
  // An answer without a body, or of a page that was closed meanwhile, has nothing to say.
  walk(await answer.json().catch(() => null));
}

/** Waits until the app has drawn a page and its own type is there. */
export async function alive(page) {
  await page.waitForSelector('h1, [role=main]', { timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
}

/** Without the marks that keep a name or a number in one piece in a sentence of the other script. */
export const plain = (text) => text.replaceAll(/[\u2066-\u2069]/g, '').replaceAll('\u00a0', ' ');

/** Everything that can be read on the page now. */
export const textOf = async (page, place = 'body') =>
  plain(await page.$eval(place, (element) => element.innerText));

/** Waits until something that can be seen has this text, or one of these. */
export async function says(page, text, { timeout = 15_000 } = {}) {
  const wanted = [text].flat().map(plain);
  for (const end = Date.now() + timeout; ; await wait(150)) {
    const now = await textOf(page);
    if (wanted.some((one) => now.includes(one))) return;
    if (Date.now() > end) throw new Error(`"${wanted[0]}" does not appear`);
  }
}

/** Something with a role and a name, as a screen reader hears it. */
export const named = (role, name) =>
  `::-p-aria([name="${name.replaceAll('"', '\\"')}"][role="${role}"])`;

/** The same, but in what lies over the page if it is there too: a sheet and the page below may both have "Save". */
async function onTop(page, role, name, timeout) {
  const everywhere = named(role, name);
  await page.waitForSelector(everywhere, { visible: true, timeout });
  const over = `[role=dialog] ${everywhere}`;
  return (await page.$(over)) ? over : everywhere;
}

/** Presses a button (or a link, a row ...) as soon as it can be pressed. */
export async function press(page, name, role = 'button', { timeout = 15_000 } = {}) {
  try {
    const selector = await onTop(page, role, name, timeout);
    await page.locator(selector).setTimeout(timeout).click();
  } catch {
    throw new Error(`there is no ${role} "${name}" to press`);
  }
}

/** Writes into a field in place of what stands there. */
export async function write(page, name, text, role = 'textbox') {
  const selector = await onTop(page, role, name, 15_000).catch(() => {
    throw new Error(`there is no field "${name}"`);
  });
  const field = await page.$(selector);
  await field.click({ count: 3 });
  await page.keyboard.press('Backspace');
  await field.type(text);
  return field;
}

/** Moves on inside of the app without loading it again, as a press on a row does. */
export async function go(page, path) {
  await page.evaluate((to) => {
    history.pushState(null, '', to);
    dispatchEvent(new PopStateEvent('popstate', { state: null }));
  }, path);
  await arrived(page, path.split('?')[0]);
}

export const arrived = (page, path) =>
  page
    .waitForFunction((to) => location.pathname === to, { timeout: 15_000 }, path)
    .catch(() => {
      throw new Error(`it stays at ${new URL(page.url()).pathname} and does not go to ${path}`);
    });
