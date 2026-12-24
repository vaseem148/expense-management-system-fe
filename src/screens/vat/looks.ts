import type { Schema } from '@/api/types';
import type { BadgeTone, ColorName, IconName } from '@/design';

/** How a status looks as a word in a line, and as a part of the bar. */
export const looks: Record<
  Schema<'VatStatus'>,
  { tone: BadgeTone; icon: IconName; part: ColorName }
> = {
  recoverable: { tone: 'ok', icon: 'check', part: 'ink' },
  blocked: { tone: 'plain', icon: 'lock', part: 'chart-2' },
  evidence_missing: { tone: 'marker', icon: 'flag', part: 'chart-3' },
  review: { tone: 'wait', icon: 'hourglass', part: 'dots' },
  no_vat: { tone: 'plain', icon: 'vat', part: 'sunken' },
};
