import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../patterns.css'), 'utf8');

describe('.dndev-floating --floating-background token', () => {
  it('paints the theme token, defaulting to the glow gradient', () => {
    expect(css).toContain(
      'background: var(--floating-background, var(--floating-glow-gradient));'
    );
  });

  it('is never declared inside .dndev-floating (would shadow the theme value)', () => {
    expect(css).not.toMatch(/^\s*--floating-background\s*:/m);
  });

  it('RTL mirrors the glow through the gradient variable, so the token still wins', () => {
    expect(css).toMatch(/&:dir\(rtl\)\s*\{\s*--floating-glow-gradient:/);
  });
});

// Regression (UAT 2026-12-01 N2): a theme setting `--floating-background: var(--popover)` on :root
// resolves it there (the root's popover), so a coloured floating variant painted it under its own
// foreground. Coloured variants paint their own colour (their local --popover), never the token.
describe('coloured variants never paint the neutral background token', () => {
  const variants = ['muted', 'primary', 'secondary', 'accent', 'destructive', 'success', 'warning'];
  it('.dndev-floating: every coloured variant paints its own glow (no specificity added)', () => {
    const selector =
      css.match(/&:where\(([^)]*\)[^{]*)\{\s*background: var\(--floating-glow-gradient\);\s*\}/)?.[1] ?? '';
    for (const variant of variants) expect(selector).toContain(`[data-variant='${variant}']`);
    expect(selector).not.toContain(`[data-variant='default']`);
  });
});

// Item 9 (UAT 2026-12-01, chat result cards): `.dndev-floating .dndev-interactive` stretches menu
// rows to the full width; it reached the buttons of a Card inside the chat panel (full-width
// "Add to cart"). A surface inside a floating container keeps its buttons' own width.
describe('floating menu-row stretch', () => {
  // Menu panels only: a date picker's or a chat panel's controls keep their own width
  it('stretches the controls of menu panels, not of every floating surface', () => {
    expect(css).toMatch(/^\.dndev-menu-content \.dndev-interactive,$/m);
    expect(css).not.toContain('.dndev-floating .dndev-interactive:where(');
    expect(css).not.toMatch(/^\.dndev-floating \.dndev-interactive,$/m);
  });
});
