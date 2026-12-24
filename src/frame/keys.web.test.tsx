import { clear, press, show } from '@/test/web';

import { useKeys } from './keys';

function Page({ keys }: { keys: Record<string, () => void> }) {
  useKeys(keys);
  return null;
}

const add = (html: string): HTMLElement => {
  const place = document.createElement('div');
  place.innerHTML = html;
  document.body.append(place);
  return place.firstElementChild as HTMLElement;
};

afterEach(clear);

it('hears single keys and two in a row, but not while somebody types', async () => {
  const next = jest.fn();
  const home = jest.fn();
  await show(<Page keys={{ j: next, 'g h': home }} />);
  await press('j');
  await press('J');
  expect(next).toHaveBeenCalledTimes(2);
  await press('g');
  await press('h');
  expect(home).toHaveBeenCalledTimes(1);
  await press('h');
  expect(home).toHaveBeenCalledTimes(1);
  await press('j', add('<input />'));
  await press('j', document.body, { ctrlKey: true });
  expect(next).toHaveBeenCalledTimes(2);
});

it('is silent under an open sheet, and leaves Space to a button that has the focus', async () => {
  const large = jest.fn();
  await show(<Page keys={{ ' ': large }} />);
  await press(' ', add('<button>Approve</button>'));
  const sheet = add('<div role="dialog"></div>');
  await press(' ');
  expect(large).not.toHaveBeenCalled();
  sheet.remove();
  await press(' ');
  expect(large).toHaveBeenCalledTimes(1);
});
