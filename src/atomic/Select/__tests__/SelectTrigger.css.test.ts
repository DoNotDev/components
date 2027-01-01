import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../Select.css'), 'utf8');

describe('Select trigger value', () => {
  it('starts like an input text and stays on one line', () => {
    expect(css).toMatch(/\.dndev-select-trigger \{[^}]*text-align: start;/);
    expect(css).toMatch(/\.dndev-select-trigger > span:first-child \{[^}]*white-space: nowrap;[^}]*\}/);
    expect(css).toMatch(/\.dndev-select-trigger > span:first-child \{[^}]*text-overflow: ellipsis;/);
  });
});
