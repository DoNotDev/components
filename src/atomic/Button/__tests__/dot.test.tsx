import { cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';

import Button from '../index';

afterEach(cleanup);

const dotsOf = (container: HTMLElement) => container.querySelectorAll('.dndev-interactive-dot');

describe('Button badge={true} (the dot)', () => {
  it('with an icon: the dot sits in the icon anchor, decorative, no value', () => {
    const { container } = render(<Button icon="ShoppingCart" badge aria-label="Cart (new)" />);
    const dot = container.querySelector('.dndev-interactive-icon-anchor > .dndev-interactive-dot');
    expect(dot).not.toBeNull();
    expect(dot!.getAttribute('aria-hidden')).toBe('true');
    expect(dot!.textContent).toBe('');
    expect(container.querySelector('.dndev-interactive-badge')).toBeNull();
  });

  it('without an icon: the dot follows the label, outside it and outside any anchor', () => {
    const { container } = render(<Button badge>Brands</Button>);
    expect(dotsOf(container)).toHaveLength(1);
    expect(container.querySelector('.dndev-interactive-icon-anchor')).toBeNull();
    const label = container.querySelector('.dndev-interactive-label')!;
    expect(label.textContent).toBe('Brands');
    expect(label.contains(dotsOf(container)[0]!)).toBe(false);
  });

  it('renders on the server (no client state)', () => {
    expect(renderToString(<Button badge>Brands</Button>)).toContain('dndev-interactive-dot');
    expect(renderToString(<Button icon="ShoppingCart" badge aria-label="Cart" />)).toContain('dndev-interactive-dot');
  });

  it('is absent without the badge', () => {
    const { container } = render(<Button>Brands</Button>);
    expect(dotsOf(container)).toHaveLength(0);
  });
});
