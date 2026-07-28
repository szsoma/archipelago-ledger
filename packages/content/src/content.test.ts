import { describe, expect, it } from 'vitest';
import {
  GOOD_IDS,
  PORT_IDS,
  ROUTES,
  SHIP_CLASS_IDS,
  validateContent,
} from './index';

describe('vertical-slice content', () => {
  it('contains the promised launch slice', () => {
    expect(GOOD_IDS).toHaveLength(6);
    expect(PORT_IDS).toHaveLength(6);
    expect(SHIP_CLASS_IDS).toEqual([
      'cutter',
      'schooner',
      'caravel',
      'brig',
      'barque',
    ]);
    expect(ROUTES).toHaveLength(8);
  });

  it('has valid IDs, market vectors, and connected route references', () => {
    expect(() => validateContent()).not.toThrow();
  });
});
