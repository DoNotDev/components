/**
 * @fileoverview The browser's close requests, for tests
 * @description happy-dom has no `CloseWatcher`: a stack of open watchers, the newest closed first
 * by {@link pressBack}, as the browser does.
 */

import { act } from '@testing-library/react';

const watchers: FakeCloseWatcher[] = [];

class FakeCloseWatcher {
  private listeners: Array<() => void> = [];

  constructor() {
    watchers.push(this);
  }

  addEventListener(_type: 'close', listener: () => void) {
    this.listeners.push(listener);
  }

  destroy() {
    const index = watchers.indexOf(this);
    if (index >= 0) watchers.splice(index, 1);
  }

  close() {
    this.destroy();
    for (const listener of this.listeners) listener();
  }
}

/** Installs the fake; `hasBeenActive`: the visitor has already touched the page. */
export function installCloseWatcher(hasBeenActive = true): void {
  watchers.length = 0;
  window.CloseWatcher = FakeCloseWatcher;
  Object.defineProperty(navigator, 'userActivation', {
    configurable: true,
    value: { hasBeenActive, isActive: hasBeenActive },
  });
}

/** Removes the fake. */
export function uninstallCloseWatcher(): void {
  delete window.CloseWatcher;
  Reflect.deleteProperty(navigator, 'userActivation');
}

/** How many overlays hold Back. */
export const heldCount = () => watchers.length;

/** Presses Back: `true` when an overlay took it, `false` when the page is left. */
export function pressBack(): boolean {
  const newest = watchers.at(-1);
  act(() => newest?.close());
  return newest !== undefined;
}
