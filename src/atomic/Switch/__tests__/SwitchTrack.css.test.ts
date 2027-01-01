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
