'use client';

/**
 * @fileoverview useViewportVisibility Hook
 * @description Tells whether a container, and each of its direct children, is on screen. The browser
 * watches every element itself (IntersectionObserver): scrolling in any container, resizing and
 * added or removed children are all seen, without a scroll listener.
 *
 * `@donotdev/components` is standalone, so `@donotdev/components` and `@donotdev/hooks` each hold
 * this file. The two copies are identical; `useViewportVisibility.test.ts` fails when they differ.
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Options for useViewportVisibility hook
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export interface UseViewportVisibilityOptions {
  /**
   * Share of the element that must show (0-1). For an element larger than the screen, the share of
   * the screen it must fill, so a long list counts as visible too.
   * @default 0.1
   */
  threshold?: number;

  /**
   * Margin added around the screen (IntersectionObserver `rootMargin`)
   * @default '50px'
   */
  rootMargin?: string;

  /**
   * Whether what was visible once stays visible
   * @default false
   */
  once?: boolean;

  /**
   * Whether to track the direct children of the container
   * @default true
   */
  trackItems?: boolean;

  /**
   * No effect: scrolling is always seen.
   * @deprecated Remove it.
   */
  enableScrollListener?: boolean;
}

/**
 * Return type for useViewportVisibility hook
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export interface UseViewportVisibilityReturn {
  /** Ref to attach to the container element */
  ref: React.RefObject<HTMLDivElement | null>;

  /** Whether the container is visible */
  isVisible: boolean;

  /** Whether the container has been visible at least once */
  hasTriggered: boolean;

  /** Positions of the visible direct children of the container */
  visibleItems: Set<number>;

  /** Whether the direct child at this position is visible */
  isItemVisible: (index: number) => boolean;
}

interface Detection {
  isVisible: boolean;
  hasTriggered: boolean;
  visibleItems: Set<number>;
}

const NOTHING_VISIBLE: Detection = {
  isVisible: false,
  hasTriggered: false,
  visibleItems: new Set(),
};

const THRESHOLD_STEPS = 11;

/**
 * Ratios at which the browser reports an element. why: an element ten screens tall never shows more
 * than a tenth of itself, so the smaller ratios are reported too and {@link isShown} decides.
 */
function reportedRatios(threshold: number): number[] {
  if (threshold <= 0) return [0];
  const highest = Math.min(threshold, 0.99);
  return [0, ...Array.from({ length: THRESHOLD_STEPS }, (_, step) => highest / 2 ** step)];
}

/** Whether the shown part reaches `threshold` of the largest part the screen could show. */
function isShown(entry: IntersectionObserverEntry, threshold: number): boolean {
  if (!entry.isIntersecting) return false;
  const { boundingClientRect: box, intersectionRect: shown } = entry;
  const screenWidth = entry.rootBounds?.width ?? window.innerWidth;
  const screenHeight = entry.rootBounds?.height ?? window.innerHeight;
  const showable = Math.min(box.width, screenWidth) * Math.min(box.height, screenHeight);
  if (showable === 0) return true;
  return (shown.width * shown.height) / showable >= Math.min(threshold, 0.99) - 0.001;
}

function isSameDetection(a: Detection, b: Detection): boolean {
  return (
    a.isVisible === b.isVisible &&
    a.hasTriggered === b.hasTriggered &&
    a.visibleItems.size === b.visibleItems.size &&
    [...a.visibleItems].every((index) => b.visibleItems.has(index))
  );
}

/**
 * Tells whether a container, and each of its direct children, is on screen.
 *
 * An element moved by a CSS transform is watched where it is drawn: animate an inner element, not
 * the direct child, when the animation depends on its visibility.
 *
 * @param options - Threshold, margin and tracking options
 * @returns The ref for the container, and what is visible
 *
 * @example Items that appear one by one
 * ```tsx
 * const { ref, isItemVisible } = useViewportVisibility({ once: true });
 *
 * return (
 *   <div ref={ref}>
 *     {items.map((item, index) => (
 *       <div key={item.id} style={{ opacity: isItemVisible(index) ? 1 : 0 }}>
 *         {item.label}
 *       </div>
 *     ))}
 *   </div>
 * );
 * ```
 *
 * @example A section rendered when it comes near the screen
 * ```tsx
 * const { ref, isVisible } = useViewportVisibility({
 *   once: true,
 *   trackItems: false,
 *   rootMargin: '200px',
 * });
 *
 * return <div ref={ref}>{isVisible ? <Chart /> : <Skeleton height={384} />}</div>;
 * ```
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export function useViewportVisibility(
  options: UseViewportVisibilityOptions = {}
): UseViewportVisibilityReturn {
  const { threshold = 0.1, rootMargin = '50px', once = false, trackItems = true } = options;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [detection, setDetection] = useState<Detection>(NOTHING_VISIBLE);

  // why: no dependencies, the container may be rendered after the first render or replaced
  useEffect(() => {
    setContainer(containerRef.current);
  });

  useEffect(() => {
    if (!container) return;

    const watched = new Set<Element>();
    const visible = new Set<Element>();
    let hasTriggered = false;

    const publish = () => {
      const isVisible = visible.has(container);
      hasTriggered ||= isVisible;
      const visibleItems = new Set<number>();
      Array.from(container.children).forEach((child, index) => {
        if (visible.has(child)) visibleItems.add(index);
      });
      const next = { isVisible, hasTriggered, visibleItems };
      setDetection((current) => (isSameDetection(current, next) ? current : next));
    };

    // why: without the API nothing can be detected, and content must not stay hidden
    if (typeof IntersectionObserver === 'undefined') {
      visible.add(container);
      if (trackItems) Array.from(container.children).forEach((child) => visible.add(child));
      publish();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!watched.has(entry.target)) return;
          if (isShown(entry, threshold)) visible.add(entry.target);
          else if (!once) visible.delete(entry.target);
        });
        publish();
      },
      { rootMargin, threshold: reportedRatios(threshold) }
    );

    const watch = (element: Element) => {
      if (watched.has(element)) return;
      watched.add(element);
      observer.observe(element);
    };

    watch(container);
    if (!trackItems) return () => observer.disconnect();

    Array.from(container.children).forEach(watch);
    const childrenObserver = new MutationObserver(() => {
      watched.forEach((element) => {
        if (element === container || element.parentElement === container) return;
        observer.unobserve(element);
        watched.delete(element);
        visible.delete(element);
      });
      Array.from(container.children).forEach(watch);
      publish();
    });
    childrenObserver.observe(container, { childList: true });

    return () => {
      childrenObserver.disconnect();
      observer.disconnect();
    };
  }, [container, threshold, rootMargin, once, trackItems]);

  const { isVisible, hasTriggered, visibleItems } = detection;
  const isItemVisible = useCallback((index: number) => visibleItems.has(index), [visibleItems]);

  return { ref: containerRef, isVisible, hasTriggered, visibleItems, isItemVisible };
}
