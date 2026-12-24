// The pictures of the README and the one that is shown beside a link, taken from the finished web app and the running server.
//
//   npm run build && npm run screenshots            all of them; a server has to run (API_URL, else http://localhost:4017)
//   npm run screenshots -- receipt cards            only these
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

import { arrive, at, go, launch, open, press, wait } from './lib/browser.mjs';
import { settled } from './lib/checks.mjs';
import { addToClaim, takeSample } from './lib/receipts.mjs';
import { startSite } from './lib/site.mjs';
import { words } from './lib/words.mjs';

const folder = 'docs/pictures';
const phone = { width: 390, height: 844 };
const wide = { width: 1440, height: 900 };

const api = process.env.API_URL ?? 'http://localhost:4017';
const site = await startSite({ api });
const browser = await launch();
mkdirSync(folder, { recursive: true });

/** A page as somebody sees it who came through one of the doors, at rest, with twice as many pixels as it needs. */
async function look(role, { path, lang = 'en', theme = 'light', screen = wide, before }) {
  const person = await arrive(browser, { site: site.address, role });
  const page = await open(person, { path: '/home', lang, theme, screen, scale: 2 });
  await settled(page);
  if (before) await before(page, person);
  else if (typeof path === 'function') await go(page, at(await path(person), lang));
  else await go(page, at(path, lang));
  await settled(page);
  await wait(1_200);
  // Nobody has pressed anything here yet: no ring around the title, no blinking line in a field.
  await page.evaluate(() => document.activeElement?.blur());
  const picture = await page.screenshot();
  await person.context.close();
  return picture;
}

const save = (picture, name) =>
  sharp(picture)
    .resize({ width: 1800, withoutEnlargement: true })
    .webp({ quality: 84 })
    .toFile(`${folder}/${name}.webp`);

/** Several phones beside each other, on the colour of the counter. */
async function phones(pictures, name) {
  const width = phone.width * 2;
  const height = phone.height * 2;
  const gap = 90;
  const mask = Buffer.from(
    `<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="88"/></svg>`,
  );
  const rim = Buffer.from(
    `<svg width="${width}" height="${height}"><rect x="3" y="3" width="${width - 6}" height="${height - 6}" rx="86" fill="none" stroke="#1E191A" stroke-width="6"/></svg>`,
  );
  const layers = await Promise.all(
    pictures.map(async (picture, index) => ({
      input: await sharp(picture)
        .composite([{ input: mask, blend: 'dest-in' }, { input: rim }])
        .png()
        .toBuffer(),
      left: gap + index * (width + gap),
      top: gap,
    })),
  );
  const all = await sharp({
    create: {
      width: gap + pictures.length * (width + gap),
      height: height + 2 * gap,
      channels: 3,
      background: '#F9DDE1',
    },
  })
    .composite(layers)
    .png()
    .toBuffer();
  await save(all, name);
}

/** The first claim that waits and has something odd about it. */
const oddClaim = async ({ ask }) => {
  const { items } = await ask('GET', '/approvals?limit=50');
  return `/approvals/${(items.find((one) => !one.clean) ?? items[0]).claim.id}`;
};

const pictures = {
  /** What it is about, in three phones: the strip, the claim, and the same app in Arabic. */
  async receipt() {
    const strip = await look('employee', {
      screen: phone,
      before: (page, person) => takeSample(page, person, 'en', 'client-lunch'),
    });
    const claim = await look('employee', {
      screen: phone,
      before: async (page, person) => {
        await takeSample(page, person, 'en', 'hotel');
        await addToClaim(page, person, 'en');
      },
    });
    const arabic = await look('employee', { screen: phone, lang: 'ar', path: '/home' });
    await phones([strip, claim, arabic], 'receipt');
  },
  async approvals() {
    await save(await look('manager', { path: oddClaim }), 'approvals');
  },
  /** The payments that have found their receipts, and why each belongs to the other. */
  async cards() {
    const matched = async (page) => {
      await go(page, '/cards');
      await settled(page);
      await press(page, words.en.cards.segments.matched, 'radio');
    };
    await save(await look('finance', { before: matched }), 'cards');
  },
  async vat() {
    await save(await look('finance', { path: '/vat', theme: 'dark' }), 'vat');
  },
  async home() {
    await save(await look('finance', { path: '/home' }), 'home');
  },
  /** What a chat or a network shows beside a link to the app: 1200 by 630. */
  async preview() {
    const person = await arrive(browser, { site: site.address });
    const page = await open(person, {
      path: '/',
      screen: { width: 1200, height: 630 },
      scale: 1,
    });
    await settled(page);
    await wait(1_500);
    await sharp(await page.screenshot())
      .png({ palette: true })
      .toFile('public/preview.png');
    await person.context.close();
  },
};

const wanted = process.argv.slice(2);
for (const [name, take] of Object.entries(pictures)) {
  if (wanted.length && !wanted.includes(name)) continue;
  await take();
  console.log(`${name} is taken`);
}
await browser.close();
site.stop();
