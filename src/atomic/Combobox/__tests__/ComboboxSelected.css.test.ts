// packages/components/src/atomic/Combobox/__tests__/ComboboxSelected.css.test.ts

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../Combobox.css'), 'utf8');

// Owner 2026-12-01: a selected option showed only a heavier weight and a 10% tint, which nobody
// could see; the 50% accent tint tells what is already selected.
describe('Combobox selected option', () => {
  it('is tinted at 50% of the accent', () => {
    expect(css).toMatch(
      /\.dndev-combobox-option-selected \{[^}]*background-color: color-mix\(in srgb, var\(--accent\) 50%, transparent\);/
    );
  });
});
