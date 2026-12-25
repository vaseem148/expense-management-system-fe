// How somebody adds a receipt, for the drive and for the pictures.
import { at, go, press, says, wait } from './browser.mjs';
import { words } from './words.mjs';

/** Presses whatever has this text: a row says more than its title, so its name is not only this. */
export async function pressText(page, text, { timeout = 15_000 } = {}) {
  await page
    .locator(`::-p-text(${text})`)
    .setTimeout(timeout)
    .click()
    .catch(() => {
      throw new Error(`there is no "${text}" to press`);
    });
}

/** Takes one of the samples and waits until its strip has printed. Gives back how many seconds that took. */
export async function takeSample(page, { ask }, lang, id, query = '') {
  const t = words[lang];
  const { samples } = await ask('GET', '/reference');
  const { title } = samples.find((sample) => sample.id === id);
  await go(page, at('/capture', lang) + query);
  await pressText(page, title[lang]);
  const begun = Date.now();
  await says(
    page,
    ['rules', 'claude'].map((engine) => t.capture.readBy(engine, true)),
    { timeout: 60_000 },
  );
  const seconds = (Date.now() - begun) / 1000;
  // The lines appear one after the other, as if they were printed.
  await wait(900);
  return seconds;
}

/**
 * Remembers which expenses somebody has. What it gives back finds the one that has come since, or null. The list of the server is in the
 * order of the days on the receipts, so the first of it is not the newest.
 */
export async function watchExpenses({ ask }) {
  const all = async () => (await ask('GET', '/expenses?limit=100')).items.map(({ id }) => id);
  const before = new Set(await all());
  return async () => {
    const added = (await all()).filter((id) => !before.has(id));
    if (added.length > 1) throw new Error(`there are ${added.length} new expenses, not one`);
    return added.length ? ask('GET', `/expenses/${added[0]}`) : null;
  };
}

/** Puts what is on the strip into the claim that is offered. Gives back the expense as the server has it. */
export async function addToClaim(page, person, lang) {
  const added = await watchExpenses(person);
  await press(page, words[lang].capture.add);
  await page
    .waitForFunction(() => /\/claims\/.+/.test(location.pathname), { timeout: 20_000 })
    .catch(() => {
      throw new Error('it does not go on to the claim');
    });
  const expense = await added();
  if (!expense) throw new Error('the server has no new expense');
  return expense;
}
