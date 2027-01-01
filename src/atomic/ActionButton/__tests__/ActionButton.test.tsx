import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { toast } from '../../../hooks/useToast';
import ActionButton from '../index';
import { useAction } from '../useAction';

afterEach(() => vi.restoreAllMocks());

describe('ActionButton', () => {
  it('REGRESSION: is ready again after an action under StrictMode', async () => {
    render(
      <StrictMode>
        <ActionButton action={async () => 1}>Go</ActionButton>
      </StrictMode>
    );
    const button = screen.getByRole<HTMLButtonElement>('button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-busy')).toBe('false'));
    expect(button.disabled).toBe(false);
  });

  it('REGRESSION: a failure without onActionError is shown', async () => {
    const error = vi.spyOn(toast, 'error');
    render(<ActionButton action={() => Promise.reject(new Error('secret'))}>Go</ActionButton>);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(error).toHaveBeenCalledWith('messages.error'));
  });

  it('REGRESSION: a throwing onSuccess is not a failed action', async () => {
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useAction({
        action: async () => 1,
        onSuccess: () => {
          throw new Error('after');
        },
        onError,
      })
    );
    await act(() => expect(result.current.execute()).rejects.toThrow('after'));
    expect(onError).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });

  it('REGRESSION: cancelling the confirmation gives the focus back to the button', async () => {
    render(
      <ActionButton action={async () => 1} confirmText="Sure?">
        Delete
      </ActionButton>
    );
    const button = screen.getByRole('button');
    button.focus();
    fireEvent.click(button);
    fireEvent.click(await screen.findByRole('button', { name: 'actions.cancel' }));
    await waitFor(() => expect(document.activeElement).toBe(button));
  });
});
