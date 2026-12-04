import type { kinds } from '../content.config';

export const kindLabels: Record<(typeof kinds)[number], string> = {
  research: 'research',
  system: 'systems',
  early: 'early work',
};
