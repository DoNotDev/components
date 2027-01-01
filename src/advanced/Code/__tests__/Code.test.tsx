import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import CodeContent from '../CodeContent';

const created = vi.hoisted(() => vi.fn());
vi.mock('shiki/core', async (original) => {
  const shiki = await original<typeof import('shiki/core')>();
  return {
    ...shiki,
    createHighlighterCore: (
      ...args: Parameters<typeof shiki.createHighlighterCore>
    ) => {
      created();
      return shiki.createHighlighterCore(...args);
    },
  };
});

describe('CodeContent', () => {
  it('REGRESSION: blocks share one highlighter, and highlight the lines they number', async () => {
    const { container } = render(
      <>
        <CodeContent className="mine">{'\n\nconst a = 1;\nconst b = 2;\n'}</CodeContent>
        <CodeContent>{'const c = 3;'}</CodeContent>
      </>
    );
    await waitFor(
      () => expect(container.querySelectorAll('.line')).toHaveLength(3),
      { timeout: 20000 }
    );
    expect(created).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll('.dndev-code-line-number')).toHaveLength(3);
    expect(container.querySelector('.dndev-code.mine')).not.toBeNull();
    expect(container.querySelector('pre')?.dir).toBe('ltr');
  }, 30000);
});
