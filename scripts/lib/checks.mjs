// What has to be true on every page, whoever looks at it, on whatever screen and in both languages. Each check gives back the lines that say
// what is wrong; no lines are good news.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { plain, wait } from './browser.mjs';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

/** Waits until nothing on the page is a grey bone any more, and until nothing moves. */
export async function settled(page, { timeout = 15_000 } = {}) {
  const loading = '[role=status][aria-label="Loading"], [role=status][aria-label="جارٍ التحميل"]';
  await page
    .waitForFunction((bones) => !document.querySelector(bones), { timeout, polling: 100 }, loading)
    .catch(() => {
      throw new Error(`still loading after ${timeout / 1000} seconds`);
    });
  await wait(350);
}

/** Nothing sticks out of the screen, except inside of something that scrolls by itself. */
export const fits = (page) =>
  page.evaluate(() => {
    // A row of chips may reach from edge to edge: it is what scrolls, and its first and last chip have room.
    const scrolls = (element) => {
      for (let up = element; up && up !== document.body; up = up.parentElement)
        if (
          /auto|scroll/.test(getComputedStyle(up).overflowX) &&
          up.scrollWidth > up.clientWidth + 1
        )
          return true;
      return false;
    };
    const out = [...document.body.querySelectorAll('*')]
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return (
          box.width > 1 &&
          (box.right > innerWidth + 1 || box.left < -1) &&
          element.checkVisibility() &&
          !element.closest('svg, [aria-hidden=true]') &&
          !scrolls(element)
        );
      })
      .map((element) => `sticks out: ${(element.innerText || element.outerHTML).slice(0, 90)}`);
    for (const place of document.querySelectorAll('*'))
      if (
        /auto|scroll/.test(getComputedStyle(place).overflowY) &&
        /auto|scroll/.test(getComputedStyle(place).overflowX) &&
        place.scrollWidth > place.clientWidth + 1 &&
        place.clientHeight > innerHeight / 2
      )
        out.push(`the page can be moved sideways: ${place.scrollWidth} in ${place.clientWidth}`);
    return [...new Set(out)].slice(0, 5);
  });

/** No text loses its end. Lists may shorten a title after its second line: those say so with `title` or are named below. */
export const whole = (page) =>
  page.evaluate(() => {
    const cut = [];
    for (const element of document.querySelectorAll('[dir=auto], input, h1, h2, h3, span')) {
      if (!element.checkVisibility() || element.closest('[aria-hidden=true]')) continue;
      const style = getComputedStyle(element);
      const clips = style.overflowX === 'hidden' || style.overflowY === 'hidden';
      if (!clips || element.tagName === 'INPUT') continue;
      const box = element.getBoundingClientRect();
      if (box.width <= 1 || box.height <= 1) continue;
      if (
        element.scrollWidth > element.clientWidth + 1 ||
        element.scrollHeight > element.clientHeight + 3
      )
        cut.push(`cut off: "${element.innerText.slice(0, 80)}"`);
    }
    return [...new Set(cut)].slice(0, 5);
  });

/** The rules of WCAG 2.2 AA that a program can check. */
export async function access(page) {
  await page.evaluate(axe);
  return page.evaluate(async () => {
    const { violations } = await window.axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      // It wants everything that is drawn in the name too: the letters of an avatar, the key "N" beside "Add receipt".
      rules: { 'label-content-name-mismatch': { enabled: false } },
    });
    return violations.map((rule) => {
      const places = rule.nodes.slice(0, 3).map((node) => {
        const data = node.any[0]?.data;
        const colours = data?.contrastRatio
          ? ` (${data.contrastRatio}: ${data.fgColor} on ${data.bgColor})`
          : '';
        return node.html.replaceAll(/ (class|style)="[^"]*"/g, '').slice(0, 130) + colours;
      });
      return `axe ${rule.id}, ${rule.nodes.length} times: ${places.join(' | ')}`;
    });
  });
}

/** All texts that can be seen or heard, without what is written from left to right on purpose. */
const textsOf = (page, without = 'script, style, noscript') =>
  page.evaluate((skip) => {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walk.nextNode()) {
      const { parentElement, textContent } = walk.currentNode;
      if (textContent.trim() && !parentElement.closest(skip) && parentElement.checkVisibility())
        texts.push(textContent.trim());
    }
    for (const element of document.querySelectorAll('[aria-label], [placeholder], [title]')) {
      if (element.closest(skip) || !element.checkVisibility()) continue;
      for (const name of ['aria-label', 'placeholder', 'title'])
        if (element.getAttribute(name)) texts.push(element.getAttribute(name));
    }
    return texts;
  }, without);

const root = (page) =>
  page.evaluate(() => `${document.documentElement.lang} ${document.documentElement.dir}`);
/** What is left of a text without the names that people have written: those come from the server, in whatever language. */
const own = (text, given) => {
  // What the words of the app keep in one piece on purpose is a name too: "\u2068Azeret Mono\u2069" (src/i18n/format.ts).
  let left = plain(text.replaceAll(/\u2068[^\u2069]*\u2069/g, ' '));
  for (const name of given) if (left.includes(name)) left = left.replaceAll(name, ' ');
  return left;
};

/** A place in a sentence that nobody has filled in. */
const hole = /\{\w+\}|\bundefined\b|\bNaN\b|\[object|\bnull\b|Invalid Date|@@/;

/** The right language and direction, no word of the other one, and no hole in a sentence. */
export async function spoken(page, lang) {
  const wrong = [];
  const is = await root(page);
  if (is !== (lang === 'ar' ? 'ar rtl' : 'en ltr')) wrong.push(`the page says it is "${is}"`);
  const texts = await textsOf(page);
  // The longest first: "Taxi" must not leave half of "Taxi to the airport" behind.
  const given = [...page.given]
    .filter((name) => name.length > 2)
    .sort((a, b) => b.length - a.length);
  wrong.push(
    ...texts.filter((text) => hole.test(text)).map((text) => `a hole: "${text.slice(0, 90)}"`),
  );
  const other =
    lang === 'ar'
      ? (text) => /[A-Za-z]{2,}(?:[\s,]+[A-Za-z]{2,}){2,}/.test(own(text, given))
      : (text) => /[\u0600-\u06ff]/.test(own(text, given)) && text !== 'العربية';
  wrong.push(...texts.filter(other).map((text) => `the other language: "${text.slice(0, 90)}"`));
  const title = await page.title();
  if (!title || hole.test(title)) wrong.push(`the title of the tab is "${title}"`);
  return [...new Set(wrong)].slice(0, 6);
}

/** Exactly one title on the page, and it has a name. */
export const titled = (page) =>
  page.evaluate(() => {
    const titles = [...document.querySelectorAll('h1')].filter((title) => title.checkVisibility());
    return titles.length === 1 && titles[0].innerText.trim()
      ? []
      : [`${titles.length} titles: ${titles.map((title) => title.innerText).join(' | ')}`];
  });

/** All of them on the page that is open now. */
export async function lookAt(page, lang) {
  const found = [];
  await settled(page).catch((error) => found.push(error.message));
  for (const check of [titled, fits, whole, access]) found.push(...(await check(page)));
  found.push(...(await spoken(page, lang)));
  return found;
}
