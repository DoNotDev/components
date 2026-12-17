// packages/components/src/atomic/Switch/__tests__/SwitchTrack.css.test.ts
// The switch's track is visible without a variant (2026-12-14): `.dndev-switch` sets its own
// --control-bg / --control-border (it does not carry `.dndev-control`, which defines them); before,
// a Switch without `variant` had no track background or border, only its thumb showed. While on,
// the thumb takes the surface colour, readable on the filled track.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../Switch.css'), 'utf8');

/** The declarations of the `.dndev-switch {` block, up to its first nested rule. */
const base = css.slice(css.indexOf('.dndev-switch {'), css.indexOf('&['));

describe('Switch track', () => {
  it('defines its track colours itself, for every variant and none', () => {
    expect(base).toMatch(/--control-bg:\s*color-mix\(/);
    expect(base).toMatch(/--control-border:\s*color-mix\(/);
    expect(base).toMatch(/background-color:\s*var\(--control-bg\)/);
    expect(base).toMatch(/border:\s*2px solid var\(--control-border\)/);
  });

  it('the thumb takes the surface colour while on, the primary foreground on primary', () => {
    expect(css).toMatch(
      /\.dndev-switch\[data-state='checked'\] \.dndev-switch-thumb \{\s*background-color: var\(--card-base\);/
    );
    expect(css).toMatch(
      /\.dndev-switch\[data-variant='primary'\]\[data-state='checked'\] \.dndev-switch-thumb \{\s*background-color: var\(--primary-foreground\);/
    );
  });
});
