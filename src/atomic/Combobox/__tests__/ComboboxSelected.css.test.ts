import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../Combobox.css'), 'utf8');

describe('Combobox selected option', () => {
  it('is tinted at 50% of the accent', () => {
    expect(css).toMatch(
      /\.dndev-combobox-option-selected \{[^}]*background-color: color-mix\(in srgb, var\(--accent\) 50%, transparent\);/
    );
  });
});
