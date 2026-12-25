import './testing';

import { act, type ReactNode } from 'react';

import { clear, press, show } from '@/test/web';

import {
  Button,
  Confirm,
  DesignProvider,
  Field,
  Finding,
  type Language,
  Money,
  Row,
  Sheet,
  StripLine,
  Table,
  Toggle,
  Txt,
} from '.';

const draw = (what: ReactNode, language: Language = 'en') =>
  show(
    <DesignProvider language={language} still>
      {what}
    </DesignProvider>,
  );
const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const tap = (on: HTMLElement) => act(async () => on.click());

afterEach(clear);

it('says an amount in words and shows it in figures', async () => {
  await draw(<Money amount={124000} />);
  expect(find('[role="img"]').getAttribute('aria-label')).toBe('1,240.00 UAE dirhams');
  expect(document.body.textContent).toBe('1,240.00');
  await draw(<Money amount={8900} currency="USD" />);
  expect(document.body.textContent).toBe('USD89.00');
});

it('makes the large figure of a strip smaller, the longer it is, and never cuts it', async () => {
  const sizes: number[] = [];
  for (const [amount, text] of [
    [78645, '786.45'],
    [278645, '2,786.45'],
    [11862040, '118,620.40'],
    [123456789, '1,234,567.89'],
  ] as const) {
    await draw(<Money amount={amount} variant="print-total" />);
    const figure = find('[role="img"]').lastElementChild as HTMLElement;
    expect(figure.textContent).toBe(text);
    expect(getComputedStyle(figure).textOverflow).not.toBe('ellipsis');
    sizes.push(Number.parseFloat(figure.style.fontSize));
  }
  const [short, thousands, hundreds, millions] = sizes as [number, number, number, number];
  expect(thousands).toBeLessThan(short);
  expect(hundreds).toBeLessThan(thousands);
  expect(millions).toBe(hundreds);
  // What a phone of 320 px leaves inside of a strip: a character of the print type is 0.61 of its size, the sign 1.05.
  expect(millions * ('1,234,567.89'.length * 0.61 + 1.05)).toBeLessThanOrEqual(244);
});

it('is one button for a whole line and reads the word for what is uncertain', async () => {
  const change = jest.fn();
  await draw(
    <StripLine label="Invoice no." value="INV-20418" print unsure="not certain" onPress={change} />,
  );
  const line = find('[role="button"]');
  expect(line.textContent).toContain('not certain');
  await tap(line);
  expect(change).toHaveBeenCalledTimes(1);
});

it('says why a button is off, and does nothing while it is busy', async () => {
  const send = jest.fn();
  await draw(<Button label="Submit" disabled reason="2 things stop this claim." onPress={send} />);
  await tap(find('[role="button"]'));
  expect(find('[role="button"]').getAttribute('aria-disabled')).toBe('true');
  expect(document.body.textContent).toContain('2 things stop this claim.');
  await draw(<Button label="Submit" busy onPress={send} />);
  await tap(find('[role="button"]'));
  expect(find('[role="button"]').getAttribute('aria-busy')).toBe('true');
  expect(send).not.toHaveBeenCalled();
});

it('names the severity of a finding for those who cannot see its colour', async () => {
  await draw(
    <Finding
      severity="stop"
      word="Stops"
      title="You claimed this before,"
      text="on 18 December."
    />,
  );
  expect(find('[role="img"]').getAttribute('aria-label')).toBe('Stops');
});

it('puts the mistake of a field in the place of its hint and ties it to the field', async () => {
  await draw(
    <Field
      label="Email"
      value="layla"
      hint="Of your company"
      error="Type the whole address."
      onChangeText={() => undefined}
    />,
  );
  const input = find('input');
  expect(input.getAttribute('aria-invalid')).toBe('true');
  const help = document.getElementById(input.getAttribute('aria-describedby')!)!;
  expect(help.getAttribute('role')).toBe('alert');
  expect(help.textContent).toBe('Type the whole address.');
  expect(document.body.textContent).not.toContain('Of your company');
});

it('puts the focus on something that can be heard when a sheet or a question opens', async () => {
  const close = jest.fn();
  await draw(<Sheet open title="Keyboard" closeLabel="Close" onClose={close} />);
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Close');
  await tap(find('[role="dialog"]').parentElement!.querySelector<HTMLElement>('[aria-hidden]')!);
  expect(close).toHaveBeenCalledTimes(1);
  await draw(
    <Confirm
      open
      title="Delete?"
      action="Delete"
      keep="Keep it"
      onAction={close}
      onClose={close}
    />,
  );
  expect(document.activeElement?.textContent).toBe('Keep it');
});

it('switches over the whole line', async () => {
  const change = jest.fn();
  await draw(<Toggle label="Less motion" value={false} onChange={change} />);
  expect(find('[role="switch"]').getAttribute('aria-checked')).toBe('false');
  await tap(find('[role="switch"]'));
  expect(change).toHaveBeenCalledWith(true);
});

it('marks the row that is open beside its list', async () => {
  await draw(<Row title="Taxi to the airport" selected onPress={() => undefined} />);
  expect(find('[role="button"]').getAttribute('aria-current')).toBe('true');
});

it('opens a row with a press, picks it with its box, and walks with the arrow keys', async () => {
  const open = jest.fn();
  const pick = jest.fn();
  await draw(
    <Table
      label="Expenses"
      rows={['a', 'b', 'c']}
      keyOf={(row) => row}
      columns={[{ key: 'name', title: 'Name', cell: (row) => <Txt>{row}</Txt> }]}
      onOpen={open}
      picked={new Set(['a'])}
      onPick={pick}
      words={{ all: 'Choose all', one: 'Choose this row' }}
    />,
  );
  const rows = [...document.querySelectorAll<HTMLElement>('[data-row]')];
  await tap(rows[1]!.querySelector<HTMLElement>('[role="checkbox"]')!);
  expect(pick).toHaveBeenCalledWith(new Set(['a', 'b']));
  expect(open).not.toHaveBeenCalled();
  await tap(rows[1]!);
  expect(open).toHaveBeenCalledWith('b');
  await press('ArrowDown', rows[1]!);
  expect(document.activeElement).toBe(rows[2]);
});

it('prints figures from left to right in Arabic, and Arabic words in a type that has them', async () => {
  await draw(
    <>
      <Txt variant="print">INV-20418</Txt>
      <Txt variant="print-small">14 ديسمبر، 14:05</Txt>
      <Txt>ليلى حداد</Txt>
    </>,
    'ar',
  );
  const look = [...document.querySelectorAll<HTMLElement>('[style*="font-family"]')].map((text) => [
    text.style.fontFamily,
    text.style.direction,
  ]);
  expect(look).toEqual([
    ['Azeret-600', 'ltr'],
    ['Cairo-500', 'rtl'],
    ['Cairo-400', 'rtl'],
  ]);
});
