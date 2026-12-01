// packages/components/src/atomic/QuantityStepper/__tests__/QuantityStepperVertical.css.test.ts

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../QuantityStepper.css'), 'utf8');

// Owner 2026-12-01: the vertical stepper is one touch-target square in every state, no gap:
// the quantity in the start half, + over − in the end half; at zero one big +.
describe('QuantityStepper vertical square', () => {
  const block = css.slice(css.indexOf('&[data-vertical] {'), css.indexOf('&[data-collapsed] {'));

  it('is a fixed square of two half-cell columns and rows', () => {
    expect(block).toContain('--quantity-half: calc(var(--quantity-cell) / 2);');
    expect(block).toContain('grid-template-columns: repeat(2, var(--quantity-half));');
    expect(block).toContain('grid-template-rows: repeat(2, var(--quantity-half));');
    expect(block).toContain('inline-size: var(--quantity-square);');
    expect(block).not.toMatch(/\bgap:/);
  });

  it('places the quantity over both rows of the start column, + then − in the end column', () => {
    expect(block).toMatch(/\.dndev-quantity-stepper-value \{\s*grid-area: 1 \/ 1 \/ -1 \/ 2;/);
    expect(block).toMatch(/\.dndev-quantity-stepper-increment \{\s*grid-area: 1 \/ 2;/);
    expect(block).toMatch(/\.dndev-quantity-stepper-decrement \{\s*grid-area: 2 \/ 2;/);
  });

  it('at zero the + spans the whole square', () => {
    expect(css).toMatch(/&\[data-vertical\]\[data-collapsed\] > \.dndev-quantity-stepper-increment \{\s*grid-area: 1 \/ 1 \/ -1 \/ -1;/);
  });
});
