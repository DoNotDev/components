// packages/components/src/styles/__tests__/variantColours.test.ts
// Variant colours are defined once (patterns.css, VARIANT COLOURS); a component lists its colour
// variants in one rule that reads --variant-fill / -fg / -ink / -line (2026-12-13).

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '../..');
const COLOURS = ['primary', 'secondary', 'accent', 'success', 'warning', 'destructive'];

/** Every CSS file of the components package (no build output). */
function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules' || name === 'dist') return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return cssFiles(path);
    return name.endsWith('.css') ? [path] : [];
  });
}

describe('variant colours: one definition', () => {
  const patterns = readFileSync(resolve(__dirname, '../patterns.css'), 'utf8');

  it('defines fill and text for every colour variant, muted apart', () => {
    for (const c of COLOURS) {
      expect(patterns).toMatch(
        new RegExp(
          `\\n\\[data-variant='${c}'\\] \\{\\s*--variant-fill: var\\(--${c}\\);\\s*--variant-fg: var\\(--${c}-foreground\\);`
        )
      );
    }
    expect(patterns).toMatch(
      /\n\[data-variant='muted'\] \{\s*--variant-fill: var\(--muted\);\s*--variant-fg: var\(--muted-foreground\);\s*--variant-ink: var\(--muted-foreground\);\s*--variant-line: var\(--border\);/
    );
  });

  it('never spells three or more colour variants with their own colour in one file', () => {
    for (const file of cssFiles(SRC)) {
      // Drop the shared definition: a selector that starts with the attribute
      const css = readFileSync(file, 'utf8').replace(/\n\[data-variant='\w+'\] \{[^}]*\}/g, '');
      const spelled = COLOURS.filter((c) =>
        new RegExp(`\\[data-variant='${c}'\\][^{]*\\{[^{}]*var\\(--${c}\\)`).test(css)
      );
      expect({ file, spelled }).toEqual({ file, spelled: spelled.length >= 3 ? [] : spelled });
    }
  });
});
