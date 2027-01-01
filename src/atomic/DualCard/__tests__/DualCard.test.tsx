/** @fileoverview A clickable DualCard answers the keyboard. */

import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import DualCard from '../index';

it('REGRESSION: a clickable DualCard is a button, its own controls stay theirs', () => {
  const onClick = vi.fn();
  render(
    <DualCard onClick={onClick} leftTitle="Left" rightCTA={<input />} />
  );
  const card = screen.getByRole('button');
  expect(card.tabIndex).toBe(0);
  fireEvent.keyDown(card, { key: 'Enter' });
  fireEvent.keyDown(card, { key: ' ' });
  fireEvent.keyDown(screen.getByRole('textbox'), { key: ' ' });
  expect(onClick).toHaveBeenCalledTimes(2);
});

it('is no button without onClick', () => {
  render(<DualCard leftTitle="Left" />);
  expect(screen.queryByRole('button')).toBeNull();
});
