import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CarouselContent, { type CarouselProps } from '../CarouselContent';

const ITEMS = ['a', 'b', 'c', 'd'];

let reducedMotion = false;
let onWideScreen: (() => void) | undefined;
let wideScreen = false;

class IdleObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  reducedMotion = false;
  wideScreen = false;
  onWideScreen = undefined;
  vi.stubGlobal('IntersectionObserver', IdleObserver);
  vi.stubGlobal('ResizeObserver', IdleObserver);
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return query.includes('reduced-motion') ? reducedMotion : wideScreen;
    },
    addEventListener: (_type: string, listener: () => void) => {
      if (query.includes('1440px')) onWideScreen = listener;
    },
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.documentElement.dir = '';
});

function renderCarousel(props: Partial<CarouselProps<string>> = {}) {
  const onActiveChange = vi.fn();
  const renderItem = vi.fn((item: string) => <span>{item}</span>);
  const { container } = render(
    <CarouselContent
      items={ITEMS}
      renderItem={renderItem}
      onActiveChange={onActiveChange}
      showDots
      {...props}
    />
  );
  const track = container.querySelector<HTMLElement>('.dndev-carousel-track');
  if (!track) throw new Error('no track');
  const next = () =>
    fireEvent.click(screen.getByRole('button', { name: 'carousel.next' }));
  const swipe = (from: number, to: number) => {
    fireEvent.touchStart(track, { touches: [{ clientX: from }] });
    fireEvent.touchMove(track, { touches: [{ clientX: to }] });
    fireEvent.touchEnd(track, { touches: [] });
  };
  return { track, next, swipe, onActiveChange, renderItem };
}

describe('Carousel moves', () => {
  it('keeps moving with reduced motion, where no transition ever ends', () => {
    reducedMotion = true;
    const { track, next, onActiveChange } = renderCarousel();
    next();
    next();
    expect(onActiveChange.mock.calls).toEqual([[1], [2]]);
    expect(track.style.transform).toBe('translateX(-200%)');
    expect(track.style.transition).toBe('none');
  });

  it('stays usable after a click on the dot of the slide already shown', () => {
    const { next, onActiveChange } = renderCarousel({ infinite: true });
    const dots = screen.getAllByRole('button', { name: 'carousel.goToSlide' });
    fireEvent.click(dots[0]!);
    expect(onActiveChange).not.toHaveBeenCalled();
    next();
    expect(onActiveChange.mock.calls).toEqual([[1]]);
  });

  it('is not ended by a transition inside a slide', () => {
    const { track, next, onActiveChange } = renderCarousel();
    next();
    fireEvent.transitionEnd(screen.getByText('a'));
    next();
    expect(onActiveChange).toHaveBeenCalledTimes(1);
    fireEvent.transitionEnd(track);
    next();
    expect(onActiveChange.mock.calls).toEqual([[1], [2]]);
  });

  it('is released when the layout changes during a move', () => {
    const { next, onActiveChange } = renderCarousel({
      slidesToShow: [1, 1, 1, 2],
    });
    next();
    wideScreen = true;
    act(() => onWideScreen?.());
    next();
    expect(onActiveChange.mock.calls).toEqual([[1], [2]]);
  });

  it('goes back to the real slide once the clone of the first one is shown', () => {
    const { track, next } = renderCarousel({
      items: ['a', 'b'],
      infinite: true,
    });
    next();
    fireEvent.transitionEnd(track);
    next();
    expect(track.style.transform).toBe('translateX(-400%)');
    fireEvent.transitionEnd(track);
    expect(track.style.transform).toBe('translateX(-200%)');
  });

  it('gives clones their own React keys', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderCarousel({ infinite: true, keyExtractor: (item) => item });
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('runs to the right in RTL', () => {
    document.documentElement.dir = 'rtl';
    const { track, next, swipe, onActiveChange } = renderCarousel({
      momentum: false,
    });
    next();
    expect(track.style.transform).toBe('translateX(100%)');
    fireEvent.transitionEnd(track);
    swipe(0, 100);
    expect(onActiveChange.mock.calls).toEqual([[1], [2]]);
  });
});

describe('Carousel swipe', () => {
  it('does not render the slides again while the finger moves', () => {
    const { track, renderItem } = renderCarousel();
    fireEvent.touchStart(track, { touches: [{ clientX: 200 }] });
    const before = renderItem.mock.calls.length;
    for (let x = 190; x > 100; x -= 10)
      fireEvent.touchMove(track, { touches: [{ clientX: x }] });
    expect(renderItem.mock.calls.length).toBe(before);
    expect(track.style.transform).not.toBe('translateX(0%)');
  });

  it('puts the slide back when the browser takes the touch over', () => {
    const { track, onActiveChange } = renderCarousel();
    fireEvent.touchStart(track, { touches: [{ clientX: 200 }] });
    fireEvent.touchMove(track, { touches: [{ clientX: 100 }] });
    fireEvent.touchCancel(track, { touches: [] });
    expect(track.style.transform).toMatch(/^translateX\(-?0%\)$/);
    expect(onActiveChange).not.toHaveBeenCalled();
  });

  it('rests on the real slide after a flick onto a clone', () => {
    vi.useFakeTimers();
    const { track, swipe, onActiveChange } = renderCarousel({ infinite: true });
    swipe(100, 200);
    fireEvent.transitionEnd(track);
    act(() => vi.advanceTimersByTime(5000));
    expect(onActiveChange.mock.calls).toEqual([[3]]);
    expect(track.style.transform).toBe('translateX(-500%)');
  });
});
