// @vitest-environment node
// packages/components/src/__tests__/rsc-explicit-exports.test.ts

/**
 * `@donotdev/components/rsc` (`src/rsc.ts`) lists its exports by name. With top-level
 * `export *` over the barrels, a server component importing one name made Next ship
 * every `'use client'` module reachable through them in the page's first-load JS.
 *
 * 1. No top-level `export *` in `rsc.ts`.
 * 2. Every value and type exported by `index.ts` (nested `export *` followed) is
 *    exported by `rsc.ts`.
 * 3. `rsc.ts` exports nothing `index.ts` does not.
 *
 * The export lists come from the TypeScript compiler API, so they cannot drift.
 *
 * @version 0.1.0
 * @since 0.3.2
 * @author AMBROISE PARK Consulting
 */

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { exportNames, parse } from '../../../../vitest.rsc-exports';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');
const RSC = join(SRC, 'rsc.ts');
const INDEX = join(SRC, 'index.ts');

const indexNames = exportNames(INDEX);
const rscNames = exportNames(RSC);

describe('@donotdev/components/rsc explicit exports', () => {
  it('has no top-level `export *`', () => {
    const stars = parse(RSC)
      .statements.filter((stmt) => ts.isExportDeclaration(stmt) && !stmt.exportClause)
      .map((stmt) => stmt.getText());
    expect(stars).toEqual([]);
  });

  it('exports every value and type of index.ts', () => {
    const missingValues = [...indexNames.values].filter((n) => !rscNames.values.has(n));
    const missingTypes = [...indexNames.types].filter((n) => !rscNames.types.has(n));
    expect({ missingValues, missingTypes }).toEqual({ missingValues: [], missingTypes: [] });
  });

  it('exports nothing index.ts does not', () => {
    const extraValues = [...rscNames.values].filter((n) => !indexNames.values.has(n));
    const extraTypes = [...rscNames.types].filter((n) => !indexNames.types.has(n));
    expect({ extraValues, extraTypes }).toEqual({ extraValues: [], extraTypes: [] });
  });
});
