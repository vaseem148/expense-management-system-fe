// A receipt in a parking garage: the app opens without a network, takes the picture, forgets nothing when it is closed, and sends it once
// when the network is back. Only with the real server: the examples of the contract remember nothing.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { alive, arrive, go, open, phone, press, says, wait, write } from '../lib/browser.mjs';
import { lookAt } from '../lib/checks.mjs';
import { pressText } from '../lib/receipts.mjs';
import { words } from '../lib/words.mjs';

const t = words.en;
/** What a browser writes by itself about requests that nobody answers. */
const nobodyThere = [/ERR_|Failed to fetch|Failed to load resource|Load failed|NetworkError/];

async function garage({ browser, site, network, people, problems, check }) {
  const person = await arrive(browser, { site, role: 'employee' });
  people.push(person);
  const { expense, folder } = await prepare(person, site);
  const page = await open(person, { screen: phone, problems, expected: nobodyThere });
  const noNetwork = async (dead) => {
    network.cut(dead);
    await page.setOfflineMode(dead);
  };
  await check('the app is kept on the device', async () => {
    // Not `navigator.serviceWorker.ready`: that waits for ever when there is none.
    const kept = await page.evaluate(async () => {
      for (let look = 0; look < 40; look++) {
        const helper = await navigator.serviceWorker.getRegistration();
        const names = (await (await caches.open('masroof-1')).keys()).map(({ url }) => url);
        if (helper?.active && names.some((url) => /_expo.*\.js$/.test(url))) return true;
        await new Promise((go) => setTimeout(go, 250));
      }
      return false;
    });
    return kept ? [] : ['its code is not there after ten seconds'];
  });
  await check('it opens without a network, at a page that was never opened', async () => {
    await noNetwork(true);
    await page.goto(`${site}/capture`, { waitUntil: 'load' });
    await alive(page);
    await says(page, t.capture.title);
    return lookAt(page, 'en');
  });
  await check('a receipt is taken, and what is known is typed', async () => {
    const chooser = page.waitForFileChooser({ timeout: 10_000 });
    await press(page, t.capture.chooseFile);
    await (await chooser).accept([join(folder, 'receipt.jpg')]);
    await says(page, t.capture.offlineHint);
    await pressText(page, t.capture.total);
    await write(page, t.capture.total, '61.75');
    await press(page, t.act.save);
    await says(page, '61.75');
    const wrong = await lookAt(page, 'en');
    await press(page, t.capture.save);
    return wrong;
  });
  await check('it waits on the device, also after the app was closed', async () => {
    await wait(500);
    await page.goto(`${site}/expenses`, { waitUntil: 'load' });
    await alive(page);
    await says(page, [t.expenses.waiting, t.expenses.waitingNetwork]);
    await says(page, '61.75');
    return lookAt(page, 'en');
  });
  await check('with a network it goes up by itself, once', async () => {
    await noNetwork(false);
    const now = () => person.ask('GET', '/expenses?limit=5');
    let there = await now();
    for (const end = Date.now() + 60_000; there.total === expense.total; there = await now()) {
      if (Date.now() > end) throw new Error('after a minute it has not arrived');
      await wait(1_000);
    }
    await wait(4_000);
    there = await now();
    const [newest] = there.items;
    return [
      ...(there.total === expense.total + 1
        ? []
        : [`there are ${there.total - expense.total} new expenses`]),
      ...(newest.amount.amount === 6175 ? [] : [`what was typed is lost: ${newest.amount.amount}`]),
    ];
  });
  await check('and the page says so without being touched', async () => {
    await page.waitForFunction((words) => !document.body.innerText.includes(words), {}, [
      t.expenses.waiting,
    ]);
    await go(page, '/home');
    return lookAt(page, 'en');
  });
  rmSync(folder, { recursive: true, force: true });
}

/** A picture to take with us, and how many expenses there are before. */
async function prepare({ ask, address }, site) {
  const folder = mkdtempSync(join(tmpdir(), 'masroof-'));
  const picture = await fetch(`${site}/api/samples/taxi/picture`, {
    headers: { 'x-forwarded-for': address },
  });
  if (!picture.ok) throw new Error(`the picture of a sample was answered with ${picture.status}`);
  writeFileSync(join(folder, 'receipt.jpg'), Buffer.from(await picture.arrayBuffer()));
  return { expense: await ask('GET', '/expenses?limit=1'), folder };
}

export const offline = [{ name: 'offline', server: 'real', run: garage }];
