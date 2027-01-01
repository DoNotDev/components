/** @fileoverview CommandDialog closes with or without a controlled `open`. */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import Command from '../../Command';
import CommandDialog from '../index';

const closeInline = () =>
  fireEvent.click(document.querySelector('.dndev-command-close-inline')!);

it('REGRESSION: the inline close button closes an uncontrolled dialog', () => {
  render(
    <CommandDialog trigger={<button>Open</button>} title="Go to">
      <Command items={[{ label: 'Home' }]} />
    </CommandDialog>
  );
  fireEvent.click(screen.getByText('Open'));
  expect(screen.queryByRole('dialog')).not.toBeNull();
  closeInline();
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('asks a controlling parent once', () => {
  const onOpenChange = vi.fn();
  render(
    <CommandDialog open onOpenChange={onOpenChange} title="Go to">
      <Command items={[{ label: 'Home' }]} />
    </CommandDialog>
  );
  closeInline();
  expect(onOpenChange.mock.calls).toEqual([[false]]);
  expect(screen.queryByRole('dialog')).not.toBeNull();
  fireEvent.click(document.querySelector('.dndev-command-dialog-close')!);
  expect(onOpenChange).toHaveBeenCalledTimes(2);
});

it('REGRESSION: closing gives the focus back to the opener, though Command focuses itself', async () => {
  const tree = (open: boolean) => (
    <>
      <button>Opener</button>
      {open && (
        <CommandDialog open>
          <Command items={[{ label: 'Home' }]} />
        </CommandDialog>
      )}
    </>
  );
  const { rerender } = render(tree(false));
  screen.getByText('Opener').focus();
  rerender(tree(true));
  expect(document.activeElement).toBe(screen.getByRole('combobox'));
  rerender(tree(false));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByText('Opener')));
});
