import { parts } from './en';
import { words } from './texts';

type Leaf = { path: string; text: string };

/** Every text that needs no number or name, with the way to it. */
function leaves(value: unknown, path = ''): Leaf[] {
  if (typeof value === 'string') return [{ path, text: value }];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, inner]) =>
    leaves(inner, path ? `${path}.${key}` : key),
  );
}

const arabicLetters = /[\u0600-\u06ff]/;
/** Written in the other language on purpose: the switch, and the two names of the languages in the settings. */
const foreign = ['language', 'nav.otherLanguage', 'settings.english', 'settings.arabic'];

it('has English words on English pages and Arabic ones on Arabic pages', () => {
  const english = leaves(words.en).filter((leaf) => !foreign.includes(leaf.path));
  expect(english.length).toBeGreaterThan(300);
  expect(english.filter((leaf) => arabicLetters.test(leaf.text))).toEqual([]);
  // Names (Claude, PDF) are wrapped so that they keep their direction; "24.12.2026" needs no letters.
  const arabic = leaves(words.ar).filter((leaf) => !foreign.includes(leaf.path));
  expect(
    arabic.filter((leaf) => /[A-Za-z]/.test(leaf.text.replace(/\u2068[^\u2069]*\u2069/g, ''))),
  ).toEqual([]);
  expect(
    arabic.filter((leaf) => /[A-Za-z]{4}/.test(leaf.text) && !arabicLetters.test(leaf.text)),
  ).toEqual([]);
});

it('writes as Masroof writes: no shouting, no empty promises, real quotes', () => {
  for (const { path, text } of leaves(words.en))
    expect([path, text]).not.toEqual([
      path,
      expect.stringMatching(/!|successful|seamless|smart|AI-powered|["']|\s{2}|^\s|\s$/),
    ]);
  for (const { path, text } of leaves(words.ar))
    expect([path, text]).not.toEqual([path, expect.stringMatching(/!|"|[٠-٩]|,(?!\d)|;|\?|\s{2}/)]);
});

it('gives every key to one part only, so that none hides another', () => {
  const keys = parts.flatMap((part) => Object.keys(part));
  expect(keys.filter((key, at) => keys.indexOf(key) !== at)).toEqual([]);
});
