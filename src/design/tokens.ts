import tokens from './tokens.json';

export type ColorName = keyof typeof tokens.light;
export type Colors = Record<ColorName, string>;

/** The only place with colour values is tokens.json: Tailwind reads the same file for the classes. */
export const palette: { light: Colors; dark: Colors } = tokens;

export const radius = { button: 14, field: 12, chip: 8, capture: 22 } as const;

export const size = {
  touch: 44,
  control: 48,
  small: 36,
  row: 56,
  bar: 64,
  rail: 232,
  railSmall: 76,
  content: 1240,
  panel: 480,
  /** Widest strip of text that reads well. */
  reading: 720,
} as const;

/** From here on the machine stands at the side; from railFrom on it has names beside its icons. */
export const wideFrom = 900;
export const railFrom = 1200;

/** Milliseconds. */
export const time = {
  line: 70,
  print: 900,
  tear: 260,
  stamp: 180,
  pin: 240,
  sheet: 240,
  leave: 200,
  chart: 400,
  fade: 120,
} as const;

/** Only what floats has a shadow. Paper lies flat. */
export const floating = '0 16px 40px -12px rgba(30, 25, 26, 0.35)';
