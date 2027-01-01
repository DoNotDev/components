import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import Sheet from '../../atomic/Sheet';
import { useSwipeToClose } from '../useSwipeToClose';

afterEach(() => vi.unstubAllGlobals());

const touch = (x: number, y: number) => ({
  pointerType: 'touch',
  pointerId: 1,
  clientX: x,
  clientY: y,
});

function Content() {
  const { ref, ...handlers } = useSwipeToClose({ onClose: () => {} });
  return (
    <div ref={ref} data-testid="content" {...handlers}>
      <p>Body</p>
    </div>
  );
}

describe('swipe to close', () => {
  it('REGRESSION: the panel never moves back while the finger goes on', () => {
    HTMLElement.prototype.setPointerCapture = vi.fn();
    render(<Content />);
    const content = screen.getByTestId('content');
    fireEvent.pointerDown(screen.getByText('Body'), touch(0, 0));
    const moved = [100, 200, 300, 500].map((y) => {
      fireEvent.pointerMove(content, touch(0, y));
      return parseFloat(content.style.transform.replace('translateY(', ''));
    });
    expect(moved).toEqual([...moved].sort((a, b) => a - b));
    expect(new Set(moved).size).toBe(4);
  });

  it.each([
    ['right', 200, 0],
    ['left', -200, 0],
    ['top', 0, -200],
    ['bottom', 0, 200],
  ] as const)(
    'REGRESSION: a %s sheet closes toward its own edge only',
    (side, x, y) => {
      HTMLElement.prototype.setPointerCapture = vi.fn();
      const onOpenChange = vi.fn();
      render(
        <Sheet open side={side} title="Panel" onOpenChange={onOpenChange}>
          Body
        </Sheet>
      );
      const panel = screen.getByRole('dialog');
      const swipe = (dx: number, dy: number) => {
        fireEvent.pointerDown(screen.getByText('Body'), touch(500, 500));
        fireEvent.pointerMove(panel, touch(500 + dx, 500 + dy));
        fireEvent.pointerUp(panel, touch(500 + dx, 500 + dy));
      };
      swipe(-x, -y);
      expect(onOpenChange).not.toHaveBeenCalled();
      swipe(x, y);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    }
  );
});
