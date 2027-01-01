import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import StackedCards from '../StackedCards';

describe('StackedCards', () => {
  it('REGRESSION: a clickable card is a button for the keyboard', () => {
    const onClick = vi.fn();
    render(<StackedCards items={[{ title: 'One', onClick }]} />);
    const card = screen.getByRole('button');
    expect(card.tabIndex).toBe(0);
    fireEvent.keyDown(card, { key: 'Enter' });
    fireEvent.keyDown(card, { key: ' ' });
    fireEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('REGRESSION: href makes the title and the call to action links', () => {
    render(<StackedCards items={[{ title: 'One', href: '/one', cta: { text: 'Go' } }]} />);
    for (const name of ['One', 'Go'])
      expect(screen.getByRole('link', { name }).getAttribute('href')).toBe('/one');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('with a call to action, that button is the only one and acts once', () => {
    const onClick = vi.fn();
    render(<StackedCards items={[{ title: 'One', onClick, cta: { text: 'Go' } }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
