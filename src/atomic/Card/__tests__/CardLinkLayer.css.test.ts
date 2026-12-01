// packages/components/src/atomic/Card/__tests__/CardLinkLayer.css.test.ts

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../Card.css'), 'utf8');

// Regression (owner 2026-12-01, UAT chat results): the body is a flex item, so its z-index 1
// applied though static and covered the title-less link's hit area: the card lifted on hover
// but a click reached nothing.
describe('href card: the link covers the body', () => {
  it('drops the body to z-index auto, not only position static', () => {
    expect(css).toMatch(
      /\.dndev-card\[data-has-link='true'\] > \.dndev-card-body \{[^}]*position: static;[^}]*z-index: auto;/
    );
  });
});
