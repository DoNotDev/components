import { describe, expect, it, vi } from 'vitest';

import { getIntersectionObserver } from '../intersectionObserver';

describe('getIntersectionObserver', () => {
  it('REGRESSION: two scroll containers never share an observer, one container reuses its own', () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(
          readonly callback: unknown,
          readonly options: unknown
        ) {}
      }
    );
    const [a, b] = [
      document.createElement('div'),
      document.createElement('div'),
    ];
    expect(getIntersectionObserver({ root: a })).not.toBe(
      getIntersectionObserver({ root: b })
    );
    expect(getIntersectionObserver({ root: a })).toBe(
      getIntersectionObserver({ root: a })
    );
    vi.unstubAllGlobals();
  });
});
