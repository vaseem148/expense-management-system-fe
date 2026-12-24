import { contrast } from './contrast';
import { palette, type ColorName } from './tokens';

/** Text and icons: at least 4.5. Every pair that a component or a page may use stands here. */
const text: [ColorName, ColorName][] = [
  ...(['page', 'paper', 'sunken'] as const).flatMap((ground): [ColorName, ColorName][] => [
    ['ink', ground],
    ['muted', ground],
    ['ok', ground],
    ['bad', ground],
  ]),
  ['on-counter', 'counter'],
  ['on-machine', 'machine'],
  ['machine-muted', 'machine'],
  ['flamingo', 'machine'],
  ['on-primary', 'primary'],
  ['on-primary', 'primary-press'],
  ['on-flamingo', 'flamingo'],
  ['on-flamingo', 'flamingo-press'],
  ['on-marker', 'marker'],
  ['on-stop', 'stop'],
  ['ok', 'ok-soft'],
  ['paper', 'ok'],
  ['bad', 'bad-soft'],
  ['paper', 'bad'],
  ['ink', 'chart-wash'],
];

/** Borders of controls, marks of charts, focus rings: at least 3. */
const marks: [ColorName, ColorName][] = [
  ['edge', 'page'],
  ['edge', 'paper'],
  ['edge', 'sunken'],
  ['chart-1', 'paper'],
  ['chart-2', 'paper'],
  ['chart-3', 'paper'],
  ['ink', 'counter'],
  ['stop', 'paper'],
];

describe.each(['light', 'dark'] as const)('%s', (theme) => {
  const colors = palette[theme];
  it.each(text)('%s can be read on %s', (front, ground) => {
    expect(contrast(colors[front], colors[ground])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(marks)('%s can be seen on %s', (front, ground) => {
    expect(contrast(colors[front], colors[ground])).toBeGreaterThanOrEqual(3);
  });
});

it('has the same names in both themes, all of them as #RRGGBB', () => {
  expect(Object.keys(palette.dark).sort()).toEqual(Object.keys(palette.light).sort());
  for (const value of [...Object.values(palette.light), ...Object.values(palette.dark)])
    expect(value).toMatch(/^#[0-9A-F]{6}$/);
});
