import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { StrictMode, useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  heldCount,
  installCloseWatcher,
  pressBack,
  uninstallCloseWatcher,
} from './closeWatcher';
import AlertDialog from '../../atomic/AlertDialog';
import Combobox from '../../atomic/Combobox';
import CommandDialog from '../../atomic/CommandDialog';
import ContextMenu from '../../atomic/ContextMenu';
import Dialog from '../../atomic/Dialog';
import DropdownMenu from '../../atomic/DropdownMenu';
import Popover from '../../atomic/Popover';
import Select from '../../atomic/Select';
import Sheet from '../../atomic/Sheet';
import { render } from '../../utils/__tests__/locale';

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  installCloseWatcher();
});

afterEach(() => {
  cleanup();
  uninstallCloseWatcher();
});

type OpenProps = { open?: boolean; onOpenChange?: (open: boolean) => void };

const overlays: Array<[string, (props: OpenProps) => ReactNode]> = [
  ['Sheet', (props) => <Sheet title="Panel" {...props} />],
  ['Dialog', (props) => <Dialog title="Panel" {...props} />],
  ['CommandDialog', (props) => <CommandDialog title="Panel" {...props} />],
  [
    'AlertDialog',
    (props) => <AlertDialog title="Sure?" confirmLabel="Yes" {...props} />,
  ],
  [
    'Popover',
    (props) => (
      <Popover trigger={<button type="button">Open</button>} {...props}>
        Text
      </Popover>
    ),
  ],
  [
    'DropdownMenu',
    (props) => (
      <DropdownMenu
        trigger={<button type="button">Open</button>}
        items={[{ label: 'One' }]}
        {...props}
      />
    ),
  ],
  [
    'Select',
    (props) => <Select options={[{ value: 'a', label: 'A' }]} {...props} />,
  ],
];

describe('Back on an open overlay', () => {
  it.each(overlays)('%s closes, once', (_name, overlay) => {
    const onOpenChange = vi.fn();
    const Host = () => {
      const [open, setOpen] = useState(true);
      return overlay({
        open,
        onOpenChange: (next) => {
          onOpenChange(next);
          setOpen(next);
        },
      });
    };
    render(<Host />);
    expect(heldCount()).toBe(1);
    expect(pressBack()).toBe(true);
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(pressBack()).toBe(false);
  });

  it('a sheet opened by its own trigger closes', () => {
    render(
      <Sheet title="Panel" trigger={<button type="button">Open</button>} />
    );
    expect(pressBack()).toBe(false);
    fireEvent.click(screen.getByText('Open'));
    expect(screen.queryByRole('dialog')).toBeTruthy();
    expect(pressBack()).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a context menu closes', () => {
    render(
      <ContextMenu trigger={<div>Area</div>} items={[{ label: 'One' }]} />
    );
    fireEvent.contextMenu(screen.getByText('Area'));
    expect(screen.queryByRole('menu')).toBeTruthy();
    expect(pressBack()).toBe(true);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('a combobox list closes', () => {
    render(<Combobox options={[{ value: 'a', label: 'A' }]} />);
    const field = screen.getByRole('combobox');
    act(() => field.focus());
    expect(field.getAttribute('aria-expanded')).toBe('true');
    expect(pressBack()).toBe(true);
    expect(field.getAttribute('aria-expanded')).toBe('false');
    expect(heldCount()).toBe(0);
  });

  it('the newest closes first', () => {
    render(
      <Sheet title="Under" trigger={<button type="button">Open sheet</button>}>
        <Dialog
          title="Over"
          trigger={<button type="button">Open dialog</button>}
        />
      </Sheet>
    );
    fireEvent.click(screen.getByText('Open sheet'));
    fireEvent.click(screen.getByText('Open dialog'));
    expect(heldCount()).toBe(2);
    pressBack();
    expect(screen.queryByText('Over')).toBeNull();
    expect(screen.queryByText('Under')).toBeTruthy();
    pressBack();
    expect(screen.queryByText('Under')).toBeNull();
    expect(pressBack()).toBe(false);
  });

  it('on an alert dialog cancels, never confirms', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(
      <AlertDialog
        trigger={<button type="button">Delete</button>}
        title="Sure?"
        confirmLabel="Yes"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    );
    fireEvent.click(screen.getByText('Delete'));
    pressBack();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});

describe('Back is not held', () => {
  it('once the overlay closed another way, and Radix keeps Escape from the browser', () => {
    render(
      <Sheet title="Panel" trigger={<button type="button">Open</button>} />
    );
    fireEvent.click(screen.getByText('Open'));
    const wasLeftToBrowser = fireEvent.keyDown(document.body, {
      key: 'Escape',
    });
    expect(wasLeftToBrowser).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(heldCount()).toBe(0);
  });

  it('once an open overlay unmounts', () => {
    const { unmount } = render(<Sheet open title="Panel" />);
    expect(heldCount()).toBe(1);
    unmount();
    expect(heldCount()).toBe(0);
  });

  it('twice in StrictMode', () => {
    render(
      <StrictMode>
        <Sheet open title="Panel" />
      </StrictMode>
    );
    expect(heldCount()).toBe(1);
  });

  it('by an overlay open on arrival, before any gesture', () => {
    installCloseWatcher(false);
    render(<Sheet open title="Panel" />);
    expect(heldCount()).toBe(0);
  });

  it('in a browser without CloseWatcher, where the overlay still opens', () => {
    uninstallCloseWatcher();
    render(<Sheet open title="Panel" />);
    expect(screen.queryByRole('dialog')).toBeTruthy();
  });
});
