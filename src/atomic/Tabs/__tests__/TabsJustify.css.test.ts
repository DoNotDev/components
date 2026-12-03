// packages/components/src/atomic/Tabs/__tests__/TabsJustify.css.test.ts

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../Tabs.css'), 'utf8');
const tsx = readFileSync(resolve(__dirname, '../index.tsx'), 'utf8');

// Owner 2026-12-01 (admin design pass): a filter row of tabs above a list is as wide as its
// labels (`justify="start"`), not a full-width strip; `stretch` stays the default look.
describe('Tabs justify', () => {
  it('defaults to stretch', () => {
    expect(tsx).toContain("justify = 'stretch',");
  });

  it('keeps tabs at their label width unless stretched', () => {
    expect(css).toMatch(
      /\.dndev-grid-component\[role='tablist'\]:not\(\[data-justify='stretch'\]\)\s*> \.dndev-interactive\[data-role='tab-trigger'\] \{\s*flex: 0 0 auto;/
    );
  });

  it('places the group at start, center or end', () => {
    expect(css).toMatch(/\[data-justify='start'\] \{\s*justify-content: flex-start;/);
    expect(css).toMatch(/\[data-justify='center'\] \{\s*justify-content: center;/);
    expect(css).toMatch(/\[data-justify='end'\] \{\s*justify-content: flex-end;/);
  });
});
