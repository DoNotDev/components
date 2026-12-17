import { render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  preloadOnIntent,
  preloadWhenIdle,
  preloadableLazy,
} from '../preloadableLazy';

function Hello({ name }: { name: string }) {
  return <p>Hello {name}</p>;
}

describe('preloadableLazy', () => {
  it('loads once however often preload is called', async () => {
    const load = vi.fn(async () => ({ default: Hello }));
    const Lazy = preloadableLazy(load);

    await Promise.all([Lazy.preload(), Lazy.preload()]);
    await Lazy.preload();

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('renders the loaded component synchronously after a preload (no fallback)', async () => {
    const Lazy = preloadableLazy(async () => ({ default: Hello }));
    await Lazy.preload();

    // No Suspense boundary and no await: a component that suspended would throw here
    const { container } = render(<Lazy name="Ada" />);

    expect(container.textContent).toBe('Hello Ada');
  });

  it('shows the Suspense fallback, then the component, when it was not preloaded', async () => {
    const Lazy = preloadableLazy(async () => ({ default: Hello }));

    render(
      <Suspense fallback={<p>loading</p>}>
        <Lazy name="Ada" />
      </Suspense>
    );

    expect(screen.getByText('loading')).toBeTruthy();
    expect(await screen.findByText('Hello Ada')).toBeTruthy();
  });

  it('swallows a failed preload and loads again on the next one', async () => {
    const load = vi
      .fn<() => Promise<{ default: typeof Hello }>>()
      .mockRejectedValueOnce(new Error('chunk failed'))
      .mockResolvedValue({ default: Hello });
    const Lazy = preloadableLazy(load);

    await expect(Lazy.preload()).resolves.toBeUndefined();
    expect(load).toHaveBeenCalledTimes(1);

    await Lazy.preload();
    expect(load).toHaveBeenCalledTimes(2);

    const { container } = render(<Lazy name="Ada" />);
    expect(container.textContent).toBe('Hello Ada');
  });
});

describe('preloadWhenIdle', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('queues a preload once per page, run when the browser is idle', () => {
    const idle = vi.fn((callback: () => void) => callback());
    vi.stubGlobal('requestIdleCallback', idle);
    const preload = vi.fn();

    preloadWhenIdle(preload);
    preloadWhenIdle(preload);

    expect(idle).toHaveBeenCalledTimes(1);
    expect(preload).toHaveBeenCalledTimes(1);
  });
});

describe('preloadOnIntent', () => {
  it('starts the preload on pointer, focus and touch, with one props object per function', () => {
    const preload = vi.fn();
    const props = preloadOnIntent(preload);

    props.onPointerEnter();
    props.onFocus();
    props.onTouchStart();

    expect(preload).toHaveBeenCalledTimes(3);
    expect(preloadOnIntent(preload)).toBe(props);
  });
});
