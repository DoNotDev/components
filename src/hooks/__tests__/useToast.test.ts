import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ACTION_TOAST_DURATION,
  TOAST_DURATIONS,
  VISIBLE_TOASTS,
  getToastState,
  removeToast,
  toast,
  useToast,
} from '../useToast';

const find = (id: string) => getToastState().toasts.find((t) => t.id === id);
const isOpen = (id: string) => find(id)?.open === true;

describe('toast store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    removeToast();
  });
  afterEach(() => {
    removeToast();
    vi.useRealTimers();
  });

  it('honours type durations longer than 5 s (regression: Radix default cut every toast at 5 s)', () => {
    const { id } = toast('error', 'Failed');
    vi.advanceTimersByTime(TOAST_DURATIONS.error - 1);
    expect(isOpen(id)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(find(id)).toBeUndefined();
  });

  it.each([0, Infinity])('keeps duration %s toasts until dismissed (regression: Infinity closed at once)', (duration) => {
    const { id, dismiss } = toast({ title: 'Stay', duration });
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(isOpen(id)).toBe(true);
    dismiss();
    expect(find(id)).toBeUndefined();
  });

  it('gives an action toast without duration the action default', () => {
    const { id } = toast({ title: 'Done', toastType: 'success', action: {} as never });
    expect(find(id)?.duration).toBe(ACTION_TOAST_DURATION);
    const explicit = toast({ title: 'Done', action: {} as never, duration: 3000 });
    expect(find(explicit.id)?.duration).toBe(3000);
  });

  it('resumes with the time left before the pause (regression: subtracted the paused time)', () => {
    const { id } = toast('success', 'Saved');
    vi.advanceTimersByTime(1000);
    // The store actions the Toaster wires to Radix onPause / onResume
    const { pause, resume } = renderHook(() => useToast()).result.current;
    pause(id);
    vi.advanceTimersByTime(60_000);
    expect(isOpen(id)).toBe(true);
    resume(id);
    vi.advanceTimersByTime(TOAST_DURATIONS.success - 1000 - 1);
    expect(isOpen(id)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(find(id)).toBeUndefined();
  });

  it('updates a toast in place when the same id is reused, restarting its timer', () => {
    toast({ id: 'retry', title: 'Try 1', toastType: 'info' });
    vi.advanceTimersByTime(4000);
    toast({ id: 'retry', title: 'Try 2', toastType: 'info' });
    expect(getToastState().toasts.filter((t) => t.id === 'retry')).toHaveLength(1);
    expect(find('retry')?.title).toBe('Try 2');
    vi.advanceTimersByTime(TOAST_DURATIONS.info - 1);
    expect(isOpen('retry')).toBe(true);
  });

  it('queues toasts beyond the visible limit without running their timer', () => {
    const oldest = toast('success', 'First');
    const later = Array.from({ length: VISIBLE_TOASTS }, (_, i) => toast('success', `Next ${i}`));
    vi.advanceTimersByTime(TOAST_DURATIONS.success);
    later.forEach(({ id }) => expect(find(id)).toBeUndefined());
    expect(isOpen(oldest.id)).toBe(true);
    vi.advanceTimersByTime(TOAST_DURATIONS.success);
    expect(find(oldest.id)).toBeUndefined();
  });

  it('calls onDismiss on every close path', () => {
    const byTimer = vi.fn();
    const byCall = vi.fn();
    toast({ title: 'A', duration: 1000, onDismiss: byTimer });
    const b = toast({ title: 'B', duration: 0, onDismiss: byCall });
    vi.advanceTimersByTime(1000);
    b.dismiss();
    expect(byTimer).toHaveBeenCalledTimes(1);
    expect(byCall).toHaveBeenCalledTimes(1);
  });

  it('dismiss() without id keeps persistent toasts', () => {
    const timed = toast('info', 'Timed');
    const stay = toast({ title: 'Stay', duration: 0 });
    toast.dismiss();
    expect(find(timed.id)).toBeUndefined();
    expect(isOpen(stay.id)).toBe(true);
  });

  it('offers per-type shortcuts with options', () => {
    const { id } = toast.warning('Careful', { description: 'Details' });
    expect(find(id)).toMatchObject({ type: 'warning', title: 'Careful', description: 'Details' });
    const short = toast('error', 'Oops', { description: 'More' });
    expect(find(short.id)).toMatchObject({ type: 'error', description: 'More' });
    expect(find(toast.success('S').id)?.type).toBe('success');
    expect(find(toast.error('E').id)?.type).toBe('error');
    expect(find(toast.info('I').id)?.type).toBe('info');
  });

  it('loading toasts stay until updated, then time out', () => {
    const { id } = toast.loading('Uploading');
    vi.advanceTimersByTime(60_000);
    expect(find(id)).toMatchObject({ open: true, loading: true });
    toast.update(id, { toastType: 'success', title: 'Uploaded', loading: false });
    expect(find(id)).toMatchObject({ type: 'success', duration: TOAST_DURATIONS.success });
    vi.advanceTimersByTime(TOAST_DURATIONS.success);
    expect(find(id)).toBeUndefined();
  });

  it('promise: loading, then success with the resolved value', async () => {
    const { id } = toast.promise(Promise.resolve(3), {
      loading: 'Saving',
      success: (n) => `Saved ${n}`,
      error: 'Failed',
    });
    expect(find(id)).toMatchObject({ title: 'Saving', loading: true });
    await Promise.resolve();
    await Promise.resolve();
    expect(find(id)).toMatchObject({ title: 'Saved 3', type: 'success', loading: false });
  });

  it('promise: error message from the rejection', async () => {
    const { id } = toast.promise(() => Promise.reject(new Error('boom')), {
      loading: 'Saving',
      success: 'Saved',
      error: (e) => (e as Error).message,
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(find(id)).toMatchObject({ title: 'boom', type: 'error', duration: TOAST_DURATIONS.error });
  });
});
