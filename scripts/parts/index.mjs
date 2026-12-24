import { decisions } from './decisions.mjs';
import { doors } from './doors.mjs';
import { keyboard } from './keyboard.mjs';
import { money } from './money.mjs';
import { offline } from './offline.mjs';
import { pages } from './pages.mjs';
import { receipt } from './receipt.mjs';
import { reload } from './reload.mjs';
import { states } from './states.mjs';

/** What the drive consists of. Parts run beside each other; each takes about a minute. */
export const parts = [
  ...receipt,
  ...decisions,
  ...money,
  ...offline,
  ...doors,
  ...pages,
  ...states,
  ...keyboard,
  ...reload,
];
