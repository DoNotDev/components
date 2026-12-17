'use client';
// packages/components/src/utils/preloadableLazy.ts

/**
 * @fileoverview Preloadable lazy components (the one load-ahead primitive)
 * @description `React.lazy` that can be warmed before it renders. Heavy chunks (calendar,
 * field editors, chat panel, an app's auth sheet) load off the critical path; this file is
 * the single place that decides when they start loading:
 * - `preloadableLazy(load)`: the component, with `.preload()`. Once the chunk is loaded it
 *   renders the resolved component synchronously: no Suspense fallback flash after a preload.
 * - `useIdlePreload(preload)` / `preloadWhenIdle(preload)` / `onIdle(callback)`: run when the browser is idle.
 * - `preloadOnIntent(preload)`: `onPointerEnter` / `onFocus` / `onTouchStart` props for the
 *   control that leads to the component (spread them on it).
 *
 * Nothing touches `window` at module level: safe on the server (preloads there are no-ops
 * for idle, and a plain import for `.preload()`).
 *
 * @version 0.1.0
 * @since 0.4.3
 * @author AMBROISE PARK Consulting
 */

import { createElement, lazy, useEffect, useState } from 'react';
import type { ComponentType, LazyExoticComponent, ReactElement } from 'react';

/** What a lazy chunk resolves to: a module whose `default` is the component. */
type LazyModule<P> = { default: ComponentType<P> };

/** A lazy component that can be loaded ahead of its first render. */
export interface PreloadableLazyComponent<P> {
  (props: P): ReactElement;
  /**
   * Start loading the component's chunk. Idempotent: one request however often it is
   * called, and none once loaded. Never rejects: a failed load is forgotten here so the
   * next `preload()` or render tries again, and the render that needed it shows the error.
   */
  preload: () => Promise<void>;
}

/**
 * `React.lazy` with `.preload()`. Render it inside `<Suspense>` like any lazy component;
 * after a preload (or any earlier render) it renders the loaded component directly.
 *
 * @param load - Dynamic import of a module whose `default` is the component
 * @returns The component, with `preload()`
 *
 * @example
 * ```tsx
 * const Editor = preloadableLazy(() => import('./Editor'));
 * <Button {...preloadOnIntent(Editor.preload)}>Edit</Button>
 * <Suspense fallback={null}><Editor /></Suspense>
 * ```
 *
 * @version 0.1.0
 * @since 0.4.3
 * @author AMBROISE PARK Consulting
 */
export function preloadableLazy<P extends object>(
  load: () => Promise<LazyModule<P>>
): PreloadableLazyComponent<P> {
  let loaded: ComponentType<P> | undefined;
  let request: Promise<LazyModule<P>> | undefined;
  let lazyComponent: LazyExoticComponent<ComponentType<P>>;

  const requestModule = (): Promise<LazyModule<P>> => {
    request ??= load().then(
      (module) => {
        loaded = module.default;
        return module;
      },
      (error: unknown) => {
        // Forget the failure: a later preload or a fresh render loads again
        request = undefined;
        lazyComponent = lazy(requestModule);
        throw error;
      }
    );
    return request;
  };
  lazyComponent = lazy(requestModule);

  function PreloadableLazy(props: P): ReactElement {
    // The type is fixed for this mount: switching from the lazy wrapper to the loaded
    // component on a later render would remount the subtree (focus, typed text lost).
    // why: React.lazy's exotic type is not a ComponentType; both render with the same props
    const [Component] = useState(
      () => (loaded ?? lazyComponent) as ComponentType<P>
    );
    return createElement(Component, props);
  }

  return Object.assign(PreloadableLazy, {
    preload: (): Promise<void> =>
      requestModule().then(
        () => undefined,
        () => undefined
      ),
  });
}

/** Preloads already queued for idle time, so each runs once per page. */
const idleQueued = new WeakSet<object>();

/** Idle delay where the browser has no `requestIdleCallback` (Safari). */
const IDLE_TIMEOUT_MS = 200;

/**
 * Run `callback` when the browser is idle (`requestIdleCallback`, else a short timer).
 * No-op on the server.
 *
 * @param callback - Work to run off the critical path
 * @returns Cancels the pending call (an effect's cleanup)
 *
 * @version 0.1.0
 * @since 0.4.3
 * @author AMBROISE PARK Consulting
 */
export function onIdle(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(callback);
    return () => window.cancelIdleCallback(handle);
  }
  const handle = window.setTimeout(callback, IDLE_TIMEOUT_MS);
  return () => window.clearTimeout(handle);
}

/**
 * Run `preload` once per page when the browser is idle ({@link onIdle}). Touch visitors,
 * whose first pointer event is the tap itself, get the chunk without waiting. No-op on
 * the server.
 *
 * @param preload - A `.preload` of a {@link preloadableLazy} component, or any warm-up function
 *
 * @version 0.1.0
 * @since 0.4.3
 * @author AMBROISE PARK Consulting
 */
export function preloadWhenIdle(preload: () => unknown): void {
  if (typeof window === 'undefined' || idleQueued.has(preload)) return;
  idleQueued.add(preload);
  onIdle(() => void preload());
}

/**
 * {@link preloadWhenIdle} from a component: queued after mount, once per page.
 *
 * @param preload - Stable function (a `.preload` or a module-level warm-up)
 *
 * @version 0.1.0
 * @since 0.4.3
 * @author AMBROISE PARK Consulting
 */
export function useIdlePreload(preload: () => unknown): void {
  useEffect(() => preloadWhenIdle(preload), [preload]);
}

/** Props that start a preload when the visitor shows intent toward a control. */
export interface PreloadIntentProps {
  onPointerEnter: () => void;
  onFocus: () => void;
  onTouchStart: () => void;
}

const intentProps = new WeakMap<object, PreloadIntentProps>();

/**
 * Pointer, keyboard focus and touch-down start the preload (the tap that opens the
 * component usually comes a few hundred ms later). Same object for the same function.
 *
 * @param preload - Stable function (a `.preload` or a module-level warm-up)
 * @returns Props to spread on the control that leads to the component
 *
 * @version 0.1.0
 * @since 0.4.3
 * @author AMBROISE PARK Consulting
 */
export function preloadOnIntent(preload: () => unknown): PreloadIntentProps {
  let props = intentProps.get(preload);
  if (!props) {
    const run = () => void preload();
    props = { onPointerEnter: run, onFocus: run, onTouchStart: run };
    intentProps.set(preload, props);
  }
  return props;
}
