import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Toaster from '..';
import { getToastState, removeToast, toast, TOAST_DURATIONS } from '../../../hooks/useToast';

const item = (text: string) => screen.getByText(text).closest('[data-toast-id]') as HTMLElement;

describe('Toaster', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    removeToast();
  });
  afterEach(() => {
    act(() => removeToast());
    vi.useRealTimers();
  });

  it('keeps an error toast past 5 s (regression: Radix closed every toast at its 5 s default)', () => {
    render(<Toaster />);
    act(() => {
      toast('error', 'Failed to save');
    });
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATIONS.error - 100);
    });
    expect(item('Failed to save').dataset.state).toBe('open');
  });

  it('keeps a persistent toast open', () => {
    render(<Toaster />);
    act(() => {
      toast({ title: 'Update available', duration: 0 });
    });
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(item('Update available').dataset.state).toBe('open');
  });

  it('removes a closed toast when its exit animation ends, and never puts store fields on the DOM', () => {
    const onDismiss = vi.fn();
    render(<Toaster />);
    let id = '';
    act(() => {
      id = toast({ title: 'Bye', duration: 0, onDismiss }).id;
    });
    const node = item('Bye');
    expect(node.hasAttribute('ondismiss')).toBe(false);
    act(() => toast.dismiss(id));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(node.dataset.state).toBe('closed');
    act(() => {
      fireEvent.animationEnd(node);
    });
    expect(getToastState().toasts).toHaveLength(0);
  });

  it('shows at most three toasts, newest in front, and a type icon', () => {
    render(<Toaster />);
    act(() => {
      ['One', 'Two', 'Three', 'Four'].forEach((title) => toast.success(title));
    });
    expect(screen.queryByText('One')).toBeNull();
    const front = item('Four');
    expect(front.hasAttribute('data-behind')).toBe(false);
    expect(item('Two').hasAttribute('data-behind')).toBe(true);
    expect(front.querySelector('.dndev-toast-icon')).not.toBeNull();
  });
});
