import { describe, expect, it } from 'vitest';
import { formatArrivalETA, formatVoyageDuration } from './format-time';

describe('formatVoyageDuration', () => {
  it('describes short and long voyages', () => {
    expect(formatVoyageDuration(12)).toBe('under a day');
    expect(formatVoyageDuration(24)).toBe('1 day');
    expect(formatVoyageDuration(48)).toBe('2 days');
  });
});

describe('formatArrivalETA', () => {
  it('shows remaining time until arrival', () => {
    expect(formatArrivalETA(12, 0)).toBe('in 12h');
    expect(formatArrivalETA(48, 0)).toBe('in 2d');
    expect(formatArrivalETA(50, 0)).toBe('in 2d 2h');
    expect(formatArrivalETA(0, 0)).toBe('arriving now');
  });
});
