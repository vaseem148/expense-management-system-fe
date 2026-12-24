// The words of the app, so that the checks press what is written on the buttons now and not what was written there once. Node takes the types
// out of the files itself; only the endings, which the bundler adds, have to be added here too.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(name, context, next) {
    const own = name.startsWith('@/');
    if (!(own || name.startsWith('.')) || /\.\w+$/.test(name)) return next(name, context);
    const file = own
      ? new URL(`../../src/${name.slice(2)}`, import.meta.url).href
      : new URL(name, context.parentURL).href;
    const ending = ['.ts', '/index.ts'].find((end) => existsSync(fileURLToPath(file + end)));
    return next(ending ? file + ending : name, context);
  },
});

const { en } = await import('../../src/i18n/en/index.ts');
const { ar } = await import('../../src/i18n/ar/index.ts');

export const words = { en, ar };

/** Who may see which page, as the navigation has it. */
export const { places } = await import('../../src/frame/places.ts');
