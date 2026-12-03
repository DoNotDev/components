// packages/components/src/styles/__tests__/compactDensity.css.test.ts

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../variables.css'), 'utf8');

/** Body of the first rule whose selector text starts at `selectorStart`. */
function ruleBody(selectorStart: string): string {
  const at = css.indexOf(selectorStart);
  expect(at).toBeGreaterThan(-1);
  const open = css.indexOf('{', at);
  return css.slice(open + 1, css.indexOf('}', open));
}

// Owner 2026-12-01: compact apps (admin, moolti) are really dense on a desktop; touch screens
// keep the touch target.
describe('compact density', () => {
  it('shrinks controls and icons with a mouse or trackpad only', () => {
    const media = css.slice(css.indexOf('@media (pointer: fine)'));
    expect(media).toMatch(
      /^@media \(pointer: fine\) \{\s*:where\(:root:has\(\.dndev-layout\[data-density='compact'\]\)\),\s*\[data-density='compact'\]:where\(:not\(\.dndev-layout\)\) \{\s*--touch-target: 36px;\s*--icon-md: 16px;/
    );
  });

  it('declares the touch sizes per density tier, never on :root', () => {
    expect(ruleBody(':root {')).not.toMatch(/--touch-target:|--icon-md:/);
    for (const tier of [':where(:root) {', "[data-density='compact']:where", "[data-density='standard']:where", "[data-density='expressive']:where"]) {
      const body = ruleBody(tier);
      expect(body).toContain('--touch-target: 48px;');
      expect(body).toContain('--icon-md: 24px;');
    }
  });
});
