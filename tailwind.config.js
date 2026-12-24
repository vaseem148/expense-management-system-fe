const plugin = require('tailwindcss/plugin');
const tokens = require('./src/design/tokens.json');

// tokens.json is the only place with colour values. Classes read them as CSS variables (web and native), charts read the
// same file through useColors().
const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(' ');
const variables = (scheme) =>
  Object.fromEntries(Object.entries(scheme).map(([name, hex]) => [`--${name}`, channels(hex)]));

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: Object.fromEntries(
        Object.keys(tokens.light).map((name) => [name, `rgb(var(--${name}) / <alpha-value>)`]),
      ),
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({ ':root': variables(tokens.light), '.dark:root': variables(tokens.dark) });
    }),
  ],
};
