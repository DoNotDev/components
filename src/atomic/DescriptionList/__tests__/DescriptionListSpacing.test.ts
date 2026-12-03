// packages/components/src/atomic/DescriptionList/__tests__/DescriptionListSpacing.test.ts

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../DescriptionList.css'), 'utf8');

// Regression (shop review): horizontal rows (one line each) were --gap-lg apart, looser
// than the two-line vertical items (cart recap rows ~68px apart).
describe('DescriptionList spacing', () => {
  it('spaces horizontal rows by --gap-sm, vertical items by --gap-md', () => {
    expect(css).toMatch(/&\[data-orientation='horizontal'\] \{\s*gap: var\(--gap-sm\);/);
    expect(css).toMatch(/\.dndev-description-list \{[^}]*gap: var\(--gap-md\);/);
  });

  // Account page (owner 2026-12-01): label and value on one line, hairlines between rows.
  // A 12.5rem term column wrapped "Numéro de TVA intracommunautaire" beside an empty value column.
  it('rows: a term column with the value beside it, hairlines, stacked below tablet', () => {
    expect(css).toMatch(/&\[data-orientation='rows'\] \{\s*gap: 0;/);
    expect(css).toContain('grid-template-columns: minmax(0, min(18rem, 40%)) minmax(0, 1fr);');
    expect(css).toContain('border-block-start: var(--border-hairline) solid var(--border);');
    expect(css).toMatch(/@media \(width < 768px\) \{\s*\.dndev-description-item \{\s*grid-template-columns: minmax\(0, 1fr\);/);
  });
});
