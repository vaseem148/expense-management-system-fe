import type { en } from '../en';
import { formatsOf } from '../format';
import { account } from './account';
import { capture } from './capture';
import { desk } from './desk';
import { sentences } from './sentences';
import { shared } from './shared';

/** Every part has the type of its English twin, so the compiler finds a word that is missing here. */
export const ar: typeof en = {
  ...formatsOf('ar'),
  ...shared,
  ...account,
  ...capture,
  ...desk,
  ...sentences,
};
