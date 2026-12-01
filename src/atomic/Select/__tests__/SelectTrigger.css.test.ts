// packages/components/src/atomic/Select/__tests__/SelectTrigger.css.test.ts

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../Select.css'), 'utf8');

// Owner 2026-12-01: the catalogue sort select centred its value and wrapped it to two lines,
// unlike the filter fields beside it.
describe('Select trigger value', () => {
  it('starts like an input text and stays on one line', () => {
    expect(css).toMatch(/\.dndev-select-trigger \{[^}]*text-align: start;/);
    expect(css).toMatch(/\.dndev-select-trigger > span:first-child \{[^}]*white-space: nowrap;[^}]*\}/);
    expect(css).toMatch(/\.dndev-select-trigger > span:first-child \{[^}]*text-overflow: ellipsis;/);
  });
});
