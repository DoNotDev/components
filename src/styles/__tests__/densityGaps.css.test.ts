// packages/components/src/styles/__tests__/densityGaps.css.test.ts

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

/** px value of a `clamp(Arem, Brem + Cvw, Drem)` declaration at viewport width `width`. */
function clampAt(body: string, token: string, width: number): number {
  const match = body.match(
    new RegExp(`--${token}: clamp\\(([\\d.]+)rem, (-?[\\d.]+)rem \\+ ([\\d.]+)vw, ([\\d.]+)rem\\);`)
  );
  expect(match, token).not.toBeNull();
  const [min, base, slope, max] = match!.slice(1).map(Number) as [number, number, number, number];
  return Math.min(Math.max(min * 16, base * 16 + (slope * width) / 100), max * 16);
}

/**
 * Owner 2026-12-12 (docs/decisions/2026-12-12-fluid-type-space/): text and gaps from one fluid
 * scale per density, Utopia model. Each density is two points, body size (px) and type ratio
 * at 375px and at 1440px; gaps are multiples of the body size.
 */
const MODEL = {
  standard: {
    min: { body: 15, ratio: 1.2 },
    max: { body: 16, ratio: 1.25 },
    gaps: { sm: [0.5, 0.5], md: [1, 1], lg: [2, 2], 'inline-sm': [0.5, 0.5], 'inline-md': [0.75, 1], 'inline-lg': [2, 2] },
    /** Gaps × body at 1920px: spacing keeps growing from 1440px, text does not. */
    gaps1920: { sm: 0.75, md: 1.5, lg: 3, 'inline-sm': 0.75, 'inline-md': 1.5, 'inline-lg': 3 },
  },
  expressive: {
    min: { body: 16, ratio: 1.28 },
    max: { body: 17, ratio: 1.45 },
    gaps: { sm: [0.75, 0.75], md: [1, 1.5], lg: [2, 3], 'inline-sm': [0.5, 0.75], 'inline-md': [0.75, 1.5], 'inline-lg': [2, 3] },
    gaps1920: { sm: 1, md: 2, lg: 4, 'inline-sm': 1, 'inline-md': 2, 'inline-lg': 4 },
  },
} as const;

const STEPS = ['base', 'lg', 'xl', '2xl', '3xl'] as const;

describe('fluid type and space', () => {
  for (const [density, model] of Object.entries(MODEL)) {
    const body = ruleBody(`[data-density='${density}']:where`);

    it(`${density}: every text step is body × ratio^n at 375px and at 1440px`, () => {
      STEPS.forEach((step, n) => {
        expect(clampAt(body, `font-size-${step}`, 375)).toBeCloseTo(model.min.body * model.min.ratio ** n, 0);
        expect(clampAt(body, `font-size-${step}`, 1440)).toBeCloseTo(model.max.body * model.max.ratio ** n, 0);
      });
    });

    it(`${density}: every gap is a multiple of the body size at 375px and at 1440px`, () => {
      for (const [gap, [atMin, atMax]] of Object.entries(model.gaps)) {
        expect(clampAt(body, `gap-${gap}`, 375)).toBeCloseTo(model.min.body * atMin, 0);
        expect(clampAt(body, `gap-${gap}`, 1440)).toBeCloseTo(model.max.body * atMax, 0);
      }
    });

    it(`${density}: from 1440px the gaps keep growing to their 1920px size`, () => {
      const large = css.slice(css.indexOf('@media (width >= 1440px)'));
      const start = large.indexOf(`[data-density='${density}']:where`);
      expect(start).toBeGreaterThan(-1);
      const open = large.indexOf('{', start);
      const largeBody = large.slice(open + 1, large.indexOf('}', open));
      for (const [gap, [, atMax]] of Object.entries(model.gaps)) {
        expect(clampAt(largeBody, `gap-${gap}`, 1440)).toBeCloseTo(model.max.body * atMax, 0);
        expect(clampAt(largeBody, `gap-${gap}`, 1920)).toBeCloseTo(
          model.max.body * model.gaps1920[gap as keyof typeof model.gaps1920],
          0
        );
      }
    });
  }

  it('makes standard the <html> default and never ties gaps to --font-size-base', () => {
    expect(css).toMatch(/:where\(:root\),\s*:where\(:root:has\(\.dndev-layout\[data-density='standard'\]\)\),/);
    expect(css).not.toMatch(/--gap-(sm|md|lg|inline-sm|inline-md|inline-lg):[^;]*--font-size-base/);
    expect(css).not.toContain('--gap-scale');
  });

  it('declares every gap token on every density tier', () => {
    for (const tier of ["[data-density='compact']:where", "[data-density='standard']:where", "[data-density='expressive']:where"]) {
      const tierBody = ruleBody(tier);
      for (const gap of ['sm', 'md', 'lg', 'inline-sm', 'inline-md', 'inline-lg']) {
        expect(tierBody, `${tier} --gap-${gap}`).toMatch(new RegExp(`--gap-${gap}: `));
      }
    }
  });

  it('pads the Section gutter with the side-margin tokens', () => {
    expect(css).toMatch(
      /--section-gutter: var\(--gap-inline-md\);\s*@media \(width >= 1024px\) \{\s*--section-gutter: var\(--gap-inline-lg\);/
    );
  });
});
