/** @fileoverview A Button rendered as a link honours `disabled` and `loading`. */

import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Button from '../index';

describe('Button with render', () => {
  it.each([{ disabled: true }, { loading: true }])(
    'REGRESSION: %o makes the link inert',
    (state) => {
      const onClick = vi.fn();
      render(
        <Button
          {...state}
          display="full"
          onClick={onClick}
          render={({ children, ...props }) => (
            <a href="/checkout" {...props}>
              {children}
            </a>
          )}
        >
          Pay
        </Button>
      );
      const link = screen.getByRole('link');
      const click = createEvent.click(link);
      fireEvent(link, click);
      expect(onClick).not.toHaveBeenCalled();
      expect(click.defaultPrevented).toBe(true);
      expect(link.getAttribute('aria-disabled')).toBe('true');
      expect(link.tabIndex).toBe(-1);
    }
  );

  it('leaves an enabled link alone', () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) =>
      event.preventDefault()
    );
    render(
      <Button
        display="full"
        onClick={onClick}
        render={({ children, ...props }) => (
          <a href="/checkout" {...props}>
            {children}
          </a>
        )}
      >
        Pay
      </Button>
    );
    fireEvent.click(screen.getByRole('link'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link').hasAttribute('aria-disabled')).toBe(false);
  });
});
