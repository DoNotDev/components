import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import MarqueeContent from '../MarqueeContent';

const SIZE = 100;
const index = (el: HTMLElement) => Array.from(el.parentElement!.children).indexOf(el);

beforeEach(() => {
  const proto = HTMLElement.prototype;
  for (const side of ['offsetLeft', 'offsetTop'] as const)
    vi.spyOn(proto, side, 'get').mockImplementation(function (this: HTMLElement) {
      return index(this) * SIZE;
    });
  for (const size of ['offsetWidth', 'offsetHeight'] as const)
    vi.spyOn(proto, size, 'get').mockReturnValue(SIZE);
  for (const size of ['clientWidth', 'clientHeight'] as const)
    vi.spyOn(proto, size, 'get').mockReturnValue(150);
  vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => (run(0), 0));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.dir = '';
});

async function marquee(props: Partial<Parameters<typeof MarqueeContent<string>>[0]>) {
  const items = ['a', 'b', 'c'];
  const ui = <MarqueeContent items={items} renderItem={(item) => item} {...props} />;
  const view = render(ui);
  await act(async () => {});
  view.rerender(
    <MarqueeContent items={[...items]} renderItem={(item) => item} {...props} />
  );
  const track = view.container.querySelector<HTMLElement>('[data-marquee-track]')!;
  const read = (name: string) => track.style.getPropertyValue(name);
  return { track, distance: read('--marquee-distance'), direction: read('--marquee-direction') };
}

describe('Marquee movement', () => {
  it('REGRESSION: infinite moves by one copy, measured with the second one there', async () => {
    const { track, distance } = await marquee({ behavior: 'infinite', direction: 'up' });
    expect(track.children).toHaveLength(6);
    expect(distance).toBe('-300px');
  });

  it('REGRESSION: the second copy is hidden from readers and the keyboard', async () => {
    const { track } = await marquee({ behavior: 'infinite' });
    const hidden = Array.from(track.children).map(
      (el) => el.getAttribute('aria-hidden') === 'true' && el.hasAttribute('inert')
    );
    expect(hidden).toEqual([false, false, false, true, true, true]);
  });

  it('REGRESSION: bounce moves by what is hidden, the other way on a right-to-left page', async () => {
    expect((await marquee({ behavior: 'bounce' })).distance).toBe('-150px');
    document.documentElement.dir = 'rtl';
    expect((await marquee({ behavior: 'bounce' })).distance).toBe('150px');
    expect(await marquee({ behavior: 'infinite', direction: 'left' })).toMatchObject({
      distance: '300px',
      direction: 'reverse',
    });
  });
});
