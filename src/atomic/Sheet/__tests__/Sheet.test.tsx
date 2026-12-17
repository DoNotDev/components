// packages/components/src/atomic/Sheet/__tests__/Sheet.test.tsx

import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FR_LOCALE, render } from '../../../utils/__tests__/locale';
import Sheet from '../index';
import {
  SheetContentPrimitive,
  SheetPortalPrimitive,
  SheetPrimitive,
  SheetTitlePrimitive,
} from '../SheetPrimitive';

afterEach(cleanup);

describe('Sheet close button name', () => {
  it('defaults to English', () => {
    render(<Sheet open title="Panel" />);
    expect(screen.getByRole('button', { name: 'Close sheet' })).toBeTruthy();
  });

  it('defaults to the UI language', () => {
    render(<Sheet open title="Panel" />, FR_LOCALE);
    expect(screen.getByRole('button', { name: 'Fermer le panneau' })).toBeTruthy();
  });

  it('uses the translated closeLabel', () => {
    render(<Sheet open title="Panel" closeLabel="Fermer le panneau" />);
    expect(screen.getByRole('button', { name: 'Fermer le panneau' })).toBeTruthy();
  });
});

describe('Sheet bleed', () => {
  const body = () => document.querySelector('.dndev-sheet-body');

  it('default: the body keeps its inline padding (no data-bleed)', () => {
    render(<Sheet open title="Panel" />);
    expect(body()?.hasAttribute('data-bleed')).toBe(false);
  });

  it('bleed: the body is marked to span the panel width', () => {
    render(<Sheet open title="Panel" bleed />);
    expect(body()?.hasAttribute('data-bleed')).toBe(true);
  });
});

/** A non-modal sheet (a docked panel) beside a page button; reports its open state. */
function Docked({ dismissOnOutside, onPointerDownOutside }: { dismissOnOutside?: boolean; onPointerDownOutside?: () => void }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button">page</button>
      <output data-testid="state">{open ? 'open' : 'closed'}</output>
      <SheetPrimitive open={open} onOpenChange={setOpen} modal={false}>
        <SheetPortalPrimitive>
          <SheetContentPrimitive
            aria-describedby={undefined}
            dismissOnOutside={dismissOnOutside}
            onPointerDownOutside={onPointerDownOutside}
          >
            <SheetTitlePrimitive>Panel</SheetTitlePrimitive>
          </SheetContentPrimitive>
        </SheetPortalPrimitive>
      </SheetPrimitive>
    </>
  );
}

const settle = () => act(async () => new Promise((r) => setTimeout(r, 0)));

describe('SheetContentPrimitive dismissOnOutside', () => {
  it('default: a press outside closes the sheet (Radix light dismiss)', async () => {
    render(<Docked />);
    await settle();
    // Radix defers a primary-button press outside to its click.
    fireEvent.pointerDown(screen.getByRole('button', { name: 'page' }));
    fireEvent.click(screen.getByRole('button', { name: 'page' }));
    await settle();
    expect(screen.getByTestId('state').textContent).toBe('closed');
  });

  it('false: a press or focus outside keeps it open, the consumer handler still runs; Escape closes it', async () => {
    const outside = vi.fn();
    render(<Docked dismissOnOutside={false} onPointerDownOutside={outside} />);
    await settle();
    const page = screen.getByRole('button', { name: 'page' });
    act(() => page.focus());
    fireEvent.pointerDown(page);
    fireEvent.click(page);
    await settle();
    expect(outside).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('state').textContent).toBe('open');
    fireEvent.keyDown(page, { key: 'Escape' });
    await settle();
    expect(screen.getByTestId('state').textContent).toBe('closed');
  });
});
