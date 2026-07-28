import { describe, expect, it } from 'vitest';
import { formatHour, formatHoursRemaining } from './format-hour';

describe('formatHour', () => {
  it('formats world hours as day and clock time', () => {
    expect(formatHour(0)).toBe('Day 1, 00:00');
    expect(formatHour(12)).toBe('Day 1, 12:00');
    expect(formatHour(90)).toBe('Day 4, 18:00');
  });
});

describe('formatHoursRemaining', () => {
  it('formats remaining hours compactly', () => {
    expect(formatHoursRemaining(100)).toBe('4d 4h left');
    expect(formatHoursRemaining(48)).toBe('2d left');
    expect(formatHoursRemaining(18)).toBe('18h left');
    expect(formatHoursRemaining(0)).toBe('overdue');
    expect(formatHoursRemaining(-3)).toBe('overdue');
  });
});
