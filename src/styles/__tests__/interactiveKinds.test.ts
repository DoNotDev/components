// packages/components/src/styles/__tests__/interactiveKinds.test.ts
// One root definition of `.dndev-interactive` (owner 2026-12-01): three kinds (Button, nav link,
// menu row) defined once in patterns.css; containers change layout only (STYLING_SYSTEM.md,
// "Interactive Controls").

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../patterns.css'), 'utf8');
const PACKAGES = resolve(__dirname, '../../../../');
const PATTERNS = resolve(__dirname, '../patterns.css');

/** Every CSS file of the framework packages (no build output, no dependencies). */
function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules' || name === 'dist') return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return cssFiles(path);
    return name.endsWith('.css') ? [path] : [];
  });
}

describe('nav link: one kind for every link to a page', () => {
  it('is transparent and hovers with the tint, like menu rows', () => {
    expect(css).toMatch(
      /&\[data-variant='ghost'\],\s*&\[data-role='nav-link'\],\s*&\[data-role='nav-trigger'\],\s*&\[data-role='menu-item'\],\s*&\[data-role='command-item'\] \{\s*background: transparent;/
    );
    expect(css).toMatch(
      /&\[data-variant='ghost'\],\s*&\[data-variant='outline'\],\s*&\[data-role='nav-link'\],[^{]*\{\s*&:where\(:not\(\.dndev-button\), \[data-role\]\):hover \{\s*background: rgb\(from var\(--primary\) r g b \/ 0\.1\);/
    );
  });

  // Owner 2026-12-01: "we need to know it's a clickable button when we hover on it"
  it('gives ghost no label-only hover', () => {
    expect(css).not.toMatch(/&\[data-variant='ghost'\] \{\s*&:hover \{\s*background: transparent;/);
  });

  it('marks the current page with a marker and a semibold label, never a tint', () => {
    const rule = css.slice(css.indexOf("[data-role='nav-trigger']\n  )[data-active='true'] {"));
    expect(rule).toMatch(/^[^}]*font-weight: var\(--font-weight-semibold\);/);
    expect(rule).toMatch(/&::after \{[^}]*inset-block: var\(--nav-marker-inset-block, auto 0\);[^}]*background-color: var\(--accent\);/);
    expect(css).not.toContain('--nav-active-background');
  });

  it('places the marker per container: underline by default, start bar in menus, end bar on demand', () => {
    expect(css).toMatch(/\.dndev-menu-content,\s*\[data-nav-marker='start'\] \{\s*--nav-marker-inset-block: 0;\s*--nav-marker-inset-inline: 0 auto;/);
    expect(css).toMatch(/\[data-nav-marker='end'\] \{\s*--nav-marker-inset-block: 0;\s*--nav-marker-inset-inline: auto 0;/);
    expect(css).toMatch(/\[data-nav-marker='underline'\] \{\s*--nav-marker-inset-block: auto 0;/);
  });
});

// Owner 2026-12-13 (docs/decisions/2026-12-13-ripple-ring-mockup.html)
// Owner 2026-12-13 (WCAG 2.4.13 AAA): keyboard focus on a menu row or nav link adds the solid
// ring, inside (the rows fill clipped containers); the pointer highlight stays tint-only.
describe('menu row and nav link focus', () => {
  it('rings keyboard focus inside the row, not the pointer highlight', () => {
    expect(css).toMatch(
      /&\[data-role='menu-item'\],\s*&\[data-role='nav-link'\] \{\s*&:focus-visible,\s*&\[data-highlighted\] \{[^}]*box-shadow: none;\s*\}\s*&:focus-visible \{\s*box-shadow: var\(--shadow-focus-inset\);/
    );
  });

  it('defines the inset ring as the solid ring drawn inside', () => {
    const vars = readFileSync(resolve(__dirname, '../variables.css'), 'utf8');
    expect(vars).toContain('--shadow-focus: 0 0 0 3px var(--ring);');
    expect(vars).toContain('--shadow-focus-inset: inset 0 0 0 3px var(--ring);');
  });
});

describe('Button: one hover for every variant, ripple ring', () => {
  const button = css.slice(css.indexOf("&.dndev-button:not([data-role], [data-variant='link']) {"));

  it('hovers every variant but link with a layer of its own text colour', () => {
    expect(button).toMatch(/&::before \{[^}]*background: currentColor;[^}]*opacity: 0;/);
    expect(button).toMatch(/&:hover:not\(:disabled\)::before \{\s*opacity: var\(--state-hover\);/);
    expect(button).toMatch(/&:active:not\(:disabled\)::before \{\s*opacity: var\(--state-press\);/);
  });

  it('leaves the per-variant hovers to other controls and role-carrying Buttons', () => {
    expect(css).not.toMatch(/\n\s*&:hover \{\s*background: color-mix/);
  });

  it('turns an outline Button border accent on hover, like a clickable card', () => {
    expect(button).toMatch(
      /&\[data-variant='outline'\]:hover:not\(:disabled\) \{\s*border-color: var\(--accent\);/
    );
  });

  it('draws the ripple as a ring spreading at constant speed, on ghost Buttons too', () => {
    expect(css).toMatch(/& \.dndev-ripple \{[^}]*radial-gradient\(closest-side, transparent/);
    expect(css).toMatch(/dndev-ripple-spread var\(--dur-heavy\) linear forwards/);
    expect(css).not.toMatch(/&\[data-variant='ghost'\],\s*&\[data-variant='link'\],[^{]*\{\s*--ripple-opacity: 0;/);
  });
});

describe('disabled: one neutral look for every control', () => {
  it('never fades a control', () => {
    const start = css.indexOf('\n.dndev-interactive {');
    const block = css.slice(start, css.indexOf('\n}\n', start));
    // `:not(:disabled)` selectors (the Button state layer) are enabled-only, not a fade
    expect(block).not.toMatch(/(?<!not\():disabled[^{]*\{[^}]*opacity/);
  });

  it('greys the label, fills filled controls with --muted, keeps loading Buttons', () => {
    expect(css).toMatch(
      /\.dndev-interactive\.dndev-interactive:is\(:disabled, \[data-disabled\]\):not\(\[data-loading\]\) \{\s*background: transparent;\s*color: var\(--muted-foreground\);/
    );
    expect(css).toMatch(/:not\(\[data-role\]\):is\(:disabled, \[data-disabled\]\):not\(\[data-loading\]\) \{\s*background: var\(--muted\);/);
  });
});

// A rule restyling `.dndev-interactive` outside patterns.css is an exception to the root
// definition. The count may only go down: lower CEILING when one is removed.
describe('interactive exceptions ratchet', () => {
  const CEILING = 80;

  it(`keeps at most ${CEILING} .dndev-interactive selectors outside patterns.css`, () => {
    const count = cssFiles(PACKAGES)
      .filter((path) => path !== PATTERNS)
      .reduce(
        (sum, path) =>
          sum + (readFileSync(path, 'utf8').match(/\.dndev-interactive(?![-\w])/g)?.length ?? 0),
        0
      );
    expect(count).toBeLessThanOrEqual(CEILING);
  });
});
