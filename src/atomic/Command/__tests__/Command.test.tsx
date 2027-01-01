/** @fileoverview Command: one index for the highlight and the keyboard, disabled items skipped. */

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import Command from '../index';

const scrolled = vi.fn();

describe('Command keyboard', () => {
  beforeEach(() => {
    scrolled.mockClear();
    HTMLElement.prototype.scrollIntoView = scrolled;
  });

  const setup = () => {
    const run = { a: vi.fn(), b: vi.fn(), c: vi.fn(), d: vi.fn() };
    render(
      <Command
        groups={[
          {
            heading: 'Group',
            items: [
              { label: 'A', disabled: true, onSelect: run.a },
              { label: 'B', onSelect: run.b },
              { label: 'C', disabled: true, onSelect: run.c },
            ],
          },
        ]}
        items={[{ label: 'D', onSelect: run.d }]}
      />
    );
    return run;
  };
  const selected = () =>
    screen.getByRole('option', { selected: true }).textContent;
  const press = (key: string) =>
    fireEvent.keyDown(screen.getByRole('combobox'), { key });

  it('REGRESSION: Enter runs the highlighted item when a disabled one comes first', () => {
    const run = setup();
    expect(selected()).toBe('B');
    press('Enter');
    expect(run.b).toHaveBeenCalledTimes(1);

    press('ArrowDown');
    expect(selected()).toBe('D');
    expect(scrolled).toHaveBeenCalledWith({ block: 'nearest' });
    press('Enter');
    expect(run.d).toHaveBeenCalledTimes(1);

    press('ArrowUp');
    expect(selected()).toBe('B');
    press('ArrowUp');
    expect(selected()).toBe('B');
    expect(run.a).not.toHaveBeenCalled();
    expect(run.c).not.toHaveBeenCalled();
  });

  it('starts again on the first match after a search', () => {
    setup();
    press('ArrowDown');
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'b' } });
    expect(selected()).toBe('B');
  });

  it('points at nothing when every match is disabled', () => {
    setup();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'a' } });
    expect(screen.queryByRole('option', { selected: true })).toBeNull();
    expect(
      screen.getByRole('combobox').getAttribute('aria-activedescendant')
    ).toBeNull();
  });
});

it('REGRESSION: Enter on a button inside an item is left to the button', () => {
  const onSelect = vi.fn();
  render(
    <Command items={[{ label: 'Home', onSelect, rightSlot: <button type="button">Star</button> }]} />
  );
  expect(fireEvent.keyDown(screen.getByText('Star'), { key: 'Enter' })).toBe(true);
  expect(onSelect).not.toHaveBeenCalled();
});
