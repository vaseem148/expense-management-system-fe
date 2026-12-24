import { formatsOf } from '../format';
import { account } from './account';
import { capture } from './capture';
import { desk } from './desk';
import { sentences } from './sentences';
import { shared } from './shared';

export const parts = [formatsOf('en'), shared, account, capture, desk, sentences] as const;

export const en = {
  ...formatsOf('en'),
  ...shared,
  ...account,
  ...capture,
  ...desk,
  ...sentences,
};
