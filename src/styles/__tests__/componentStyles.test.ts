// packages/components/src/styles/__tests__/componentStyles.test.ts

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '../..');
const STYLES = resolve(__dirname, '..');
const bundle = readFileSync(join(STYLES, 'index.css'), 'utf8');

/** Every component stylesheet under src/, outside styles/ (components import none of them). */
function componentStylesheets(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return path === STYLES || entry.name === '__tests__' ? [] : componentStylesheets(path);
    return entry.name.endsWith('.css') ? [path] : [];
  });
}

describe('component styles bundle', () => {
  it('styles/index.css imports every component stylesheet (a component ships no CSS of its own)', () => {
    const missing = componentStylesheets(SRC)
      .map((path) => relative(STYLES, path).split('\\').join('/'))
      .filter((path) => !bundle.includes(`@import '${path}';`));
    expect(missing).toEqual([]);
  });
});
