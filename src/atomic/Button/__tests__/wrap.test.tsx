import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import Button from '../index';

// Button `wrap`: a label that is content wraps instead of being cut with an ellipsis.
describe('Button wrap', () => {
  it('marks a wrapping button, and only that one', () => {
    expect(renderToString(<Button wrap>Comment conseiller ces produits à mes clientes ?</Button>)).toContain(
      'data-wrap="true"'
    );
    expect(renderToString(<Button>Envoyer</Button>)).not.toContain('data-wrap');
  });

  it('CSS: the wrapping label is not clipped and the button keeps the touch target', () => {
    const css = readFileSync(resolve(__dirname, '../../../styles/patterns.css'), 'utf8');
    const button = css.match(/\.dndev-interactive\[data-wrap='true'\] \{([^}]*)\}/)?.[1] ?? '';
    const label = css.match(/\.dndev-interactive\[data-wrap='true'\] > \.dndev-interactive-label \{([^}]*)\}/)?.[1] ?? '';
    expect(button).toContain('height: auto');
    expect(button).toContain('min-height: var(--touch-target)');
    expect(label).toContain('white-space: normal');
    expect(label).toContain('overflow: visible');
    expect(label).toContain('text-overflow: clip');
  });
});
