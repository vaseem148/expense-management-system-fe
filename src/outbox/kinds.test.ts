import { fit, kindOf } from './kinds';

const bytes = (...parts: (string | number[])[]) =>
  new Uint8Array(
    parts.flatMap((part) =>
      typeof part === 'string' ? [...part].map((letter) => letter.charCodeAt(0)) : part,
    ),
  );

test.each([
  ['a JPEG', bytes([0xff, 0xd8, 0xff, 0xe0]), 'image'],
  ['a PNG', bytes([0x89], 'PNG', [13, 10, 26, 10]), 'image'],
  ['a WebP', bytes('RIFF', [1, 2, 3, 4], 'WEBPVP8 '), 'image'],
  ['a HEIC of a phone', bytes([0, 0, 0, 24], 'ftypheic'), 'image'],
  ['a PDF', bytes('%PDF-1.7'), 'pdf'],
  ['a film of a phone', bytes([0, 0, 0, 24], 'ftypqt  '), 'video'],
  ['a film', bytes([0, 0, 0, 24], 'ftypisom'), 'video'],
  ['an old film', bytes('RIFF', [1, 2, 3, 4], 'AVI LIST'), 'video'],
  ['a film of a browser', bytes([0x1a, 0x45, 0xdf, 0xa3]), 'video'],
  ['a letter', bytes('Dear Sir or Madam'), 'other'],
  ['nothing', bytes(), 'other'],
])('%s is recognised by its content', (_, content, kind) => {
  expect(kindOf(content)).toBe(kind);
});

test('a picture is made smaller, never larger', () => {
  expect(fit(4032, 3024)).toEqual({ width: 2000, height: 1500 });
  expect(fit(3024, 4032)).toEqual({ width: 1500, height: 2000 });
  expect(fit(800, 1200)).toEqual({ width: 800, height: 1200 });
});
