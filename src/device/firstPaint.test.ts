import { readFileSync } from 'node:fs';

import { palette } from '@/design/tokens';

const file = (name: string) => readFileSync(`public/${name}`, 'utf8');

// These files are read by the browser before the app is there, so they cannot take the colours from the design.
it('paints the first moment in the colours of the design', () => {
  const css = file('boot.css').toUpperCase();
  expect(css).toMatch(
    new RegExp(`BACKGROUND: ${palette.light.page};\\s+COLOR: ${palette.light.ink}`),
  );
  expect(css).toMatch(
    new RegExp(`BACKGROUND: ${palette.dark.page};\\s+COLOR: ${palette.dark.ink}`),
  );
  const js = file('boot.js').toUpperCase();
  expect(js).toContain(`DARK ? '${palette.dark.counter}' : '${palette.light.counter}'`);
  expect(file('index.html').toUpperCase()).toContain(
    `NAME="THEME-COLOR" CONTENT="${palette.light.counter}"`,
  );
  for (const language of ['en', 'ar']) {
    const app = JSON.parse(file(`${language}.webmanifest`));
    expect(app).toMatchObject({
      lang: language,
      background_color: palette.light.page.toLowerCase(),
      theme_color: palette.light.counter.toLowerCase(),
    });
  }
});
