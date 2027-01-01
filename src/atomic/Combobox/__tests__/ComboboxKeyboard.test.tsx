import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { render } from '../../../utils/__tests__/locale';
import Combobox from '../index';

const options = [
  { value: 'toner', label: 'Lotion' },
  { value: 'serum', label: 'Serum' },
];
const input = () => screen.getByRole('combobox');

describe.each([
  ['plain', undefined],
  ['with chips', <span key="chip">Chip</span>],
])('Combobox keyboard, %s', (_, chips) => {
  it('REGRESSION: the input names the highlighted option', () => {
    render(
      <Combobox
        label="Product"
        chips={chips}
        options={options}
        onValueChange={() => {}}
      />
    );
    fireEvent.focus(input());
    expect(input().hasAttribute('aria-activedescendant')).toBe(false);
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    expect(input().getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: 'Serum' }).id
    );
  });

  it('REGRESSION: opening is reported once, and moving to another field closes', () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <Combobox
          label="Product"
          chips={chips}
          options={options}
          onOpenChange={onOpenChange}
        />
        <button type="button">Next</button>
      </>
    );
    fireEvent.focus(input());
    fireEvent.click(input());
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    fireEvent.blur(input(), {
      relatedTarget: screen.getAllByRole('option')[0],
    });
    expect(screen.queryByRole('listbox')).toBeTruthy();
    fireEvent.blur(input(), {
      relatedTarget: screen.getByRole('button', { name: 'Next' }),
    });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});

describe('Combobox without a match', () => {
  it('REGRESSION: arrows on an empty list do nothing, the next match can be chosen', () => {
    const onValueChange = vi.fn();
    render(<Combobox options={options} onValueChange={onValueChange} />);
    fireEvent.focus(input());
    fireEvent.change(input(), { target: { value: 'zzz' } });
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    fireEvent.change(input(), { target: { value: 'ser' } });
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(onValueChange).toHaveBeenCalledWith('serum');
  });
});
