/** @fileoverview ColorPicker keyboard. */

import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import ColorPicker from '../index';

const swatches = ['#111111', '#222222', '#333333', '#444444'].map((value) => ({
  value,
  label: value,
}));

describe('ColorPicker keyboard', () => {
  it.each([
    ['ltr', 'ArrowRight', 2],
    ['ltr', 'ArrowLeft', 0],
    ['rtl', 'ArrowRight', 0],
    ['rtl', 'ArrowLeft', 2],
  ])('REGRESSION: in %s, %s goes to swatch %i', (direction, key, expected) => {
    render(
      <div style={{ direction: direction as 'ltr' | 'rtl' }}>
        <ColorPicker swatches={swatches} />
      </div>
    );
    const group = screen.getByRole('radiogroup');
    group.style.direction = direction;
    const radios = screen.getAllByRole('radio');
    act(() => radios[1]?.focus());
    fireEvent.focus(radios[1]!);
    fireEvent.keyDown(group, { key });
    expect(document.activeElement).toBe(radios[expected]);
  });

  it('REGRESSION: a shorter list keeps one swatch in the tab order', () => {
    const { rerender } = render(<ColorPicker swatches={swatches} />);
    fireEvent.focus(screen.getAllByRole('radio')[3]!);
    rerender(<ColorPicker swatches={swatches.slice(0, 2)} />);
    expect(screen.getAllByRole('radio').map((radio) => radio.tabIndex)).toEqual([0, -1]);
  });
});
