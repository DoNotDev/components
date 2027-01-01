import { describe, expect, it } from 'vitest';

import { parseAnyDate, toISODateTime } from '../date';

const read = (text: string, locale?: string) => {
  const date = parseAnyDate(text, locale);
  return date && toISODateTime(date);
};

describe('parseAnyDate', () => {
  it('REGRESSION: reads a numeric date in the order of the language', () => {
    expect(read('03/04/2026', 'en-US')).toBe('2026-03-04T00:00');
    expect(read('03/04/2026', 'fr')).toBe('2026-04-03T00:00');
    expect(read('03/04/2026')).toBe('2026-04-03T00:00');
  });

  it('reads the other order when the usual one names no day', () => {
    expect(read('12/25/2026', 'fr')).toBe('2026-12-25T00:00');
    expect(read('25/12/2026 14:30', 'en-US')).toBe('2026-12-25T14:30');
  });

  it('REGRESSION: a day that does not exist is refused, not moved to another one', () => {
    expect(read('31/02/2026', 'fr')).toBeNull();
    expect(read('2026-02-31')).toBeNull();
    expect(read('2026-12-28T25:00')).toBeNull();
  });
});
