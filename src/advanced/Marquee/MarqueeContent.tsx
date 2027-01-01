'use client';

/**
 * @fileoverview Marquee Content Component
 * @description Production-grade marquee with accessibility, reduced motion support, and smart behavior detection
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { useRef, useState, useEffect } from 'react';
import type { ReactNode } from 'react';

import Stack from '../../atomic/Stack';
import { GAP_VARIANT } from '../../styles/componentConstants';
import { withCssVars } from '../../utils/cssVars';
import { addEventListener } from '../../utils/eventListener';
import { cn } from '../../utils/helpers';
import { observeElement } from '../../utils/intersectionObserver';
import { useComponentTranslate } from '../../utils/translator';

/** Props for the Marquee component -- infinitely scrolling content strip. */
export type MarqueeProps<T = unknown> = {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  className?: string;
  itemClassName?: string;
  gap?: 'none' | 'tight' | 'medium' | 'large';
  speed?: number;
  direction?: 'left' | 'right' | 'up' | 'down' | 'auto';
  /** Pause while the pointer is over the strip. @default true */
  pauseOnHover?: boolean;
  ariaLabel?: string;
  reducedMotion?: 'respect' | 'ignore';
  behavior?: 'bounce' | 'infinite' | 'auto';
  /** Pause while focus is inside the strip (keyboard users reading an item). @default true */
  pauseOnFocusWithin?: boolean;
  easing?: 'linear' | 'ease-in-out' | 'ease-out';
};

/** Size of the first `count` items along the axis: one copy, whether the track holds one or two. */
function measureItems(
  track: HTMLElement,
  count: number,
  isVertical: boolean
): number {
  const items = Array.from(track.children)
    .slice(0, count)
    .filter((child) => child instanceof HTMLElement);
  const starts = items.map((el) => (isVertical ? el.offsetTop : el.offsetLeft));
  const ends = items.map((el) =>
    isVertical
      ? el.offsetTop + el.offsetHeight
      : el.offsetLeft + el.offsetWidth
  );
  return items.length > 0 ? Math.max(...ends) - Math.min(...starts) : 0;
}

const EASING_VALUES = {
  linear: 'linear',
  'ease-in-out': 'ease-in-out',
  'ease-out': 'ease-out',
} as const;

/**
 * Marquee Content Component - Core implementation
 *
 * This is the heavy implementation that gets lazy loaded.
 * The wrapper component handles Suspense and fallbacks.
 *
 * Production-grade marquee with:
 * - Perfect accessibility (WCAG 2.1 AA compliant)
 * - Reduced motion support
 * - Smart behavior detection
 * - Intersection Observer optimization
 * - SSR/CSR safe with graceful fallbacks
 */
function Marquee<T = unknown>({
  items,
  renderItem,
  className,
  itemClassName,
  gap = GAP_VARIANT.MEDIUM,
  speed = 48,
  direction = 'auto',
  pauseOnHover = true,
  ariaLabel,
  reducedMotion = 'respect',
  behavior = 'auto',
  pauseOnFocusWithin = true,
  easing = 'ease-in-out',
}: MarqueeProps<T>) {
  const translate = useComponentTranslate();
  const [isRTL, setIsRTL] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const htmlEl = document.documentElement;
    setIsRTL(htmlEl.dir === 'rtl');

    const observer = new MutationObserver(() => {
      setIsRTL(htmlEl.dir === 'rtl');
    });
    observer.observe(htmlEl, { attributes: true, attributeFilter: ['dir'] });

    return () => observer.disconnect();
  }, []);

  let finalDirection = direction;
  if (direction === 'auto') {
    finalDirection = isRTL ? 'right' : 'left';
  }

  const isVertical = finalDirection === 'up' || finalDirection === 'down';

  const shouldAnimate = reducedMotion === 'ignore' || !prefersReducedMotion;
  let finalBehavior = behavior;
  if (behavior === 'auto') {
    finalBehavior = items.length <= 20 ? 'bounce' : 'infinite';
  }

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [cycleMs, setCycleMs] = useState<number>(8000);
  const [scrollDistance, setScrollDistance] = useState<number>(0);
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const [contentOverflows, setContentOverflows] = useState<boolean>(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const cleanup = observeElement(
      containerRef.current,
      (entry) => setIsVisible(entry.isIntersecting),
      { threshold: 0 }
    );

    return cleanup;
  }, []);

  useEffect(() => {
    if (
      !containerRef.current ||
      typeof window === 'undefined' ||
      !shouldAnimate
    )
      return;

    const container = containerRef.current;
    const track = container.querySelector(
      '[data-marquee-track]'
    ) as HTMLElement | null;
    if (!track) return;

    const measureContent = () => {
      const containerSize = isVertical
        ? container.clientHeight
        : container.clientWidth;
      const contentSize = measureItems(track, items.length, isVertical);
      const overflow = Math.max(0, contentSize - containerSize);

      setContentOverflows(overflow > 0);

      if (overflow > 0) {
        const pxPerSec = Math.min(512, Math.max(12, speed));

        if (finalBehavior === 'bounce') {
          const durationMs = ((overflow * 2) / pxPerSec) * 1000;
          setCycleMs(Math.max(2000, Math.floor(durationMs)));
          setScrollDistance(overflow);
        } else {
          const { rowGap, columnGap } = getComputedStyle(track);
          const itemGap = parseFloat(isVertical ? rowGap : columnGap);
          const distance = contentSize + (Number.isNaN(itemGap) ? 0 : itemGap);
          setCycleMs(
            Math.max(2000, Math.floor((distance / pxPerSec) * 1000))
          );
          setScrollDistance(distance);
        }
      } else {
        setCycleMs(0);
        setScrollDistance(0);
      }
    };

    const initialMeasure = () => requestAnimationFrame(measureContent);
    initialMeasure();

    if (typeof ResizeObserver !== 'undefined') {
      const resizeObserver = new ResizeObserver(() => {
        requestAnimationFrame(measureContent);
      });

      resizeObserver.observe(container);

      return () => resizeObserver.disconnect();
    } else {
      const handleResize = () => requestAnimationFrame(measureContent);
      return addEventListener(window, 'resize', handleResize);
    }
  }, [items, speed, isVertical, shouldAnimate, finalBehavior, gap]);

  const getAnimationDirection = () => {
    if (isVertical) {
      return finalDirection === 'up' ? 'normal' : 'reverse';
    } else {
      return (finalDirection === 'left') !== isRTL ? 'normal' : 'reverse';
    }
  };

  const renderContent = () => {
    if (finalBehavior === 'infinite' && contentOverflows) {
      return [...items, ...items].map((item, idx) => (
        <div
          key={idx}
          className={cn('dndev-flex-shrink-0', itemClassName)}
          {...(idx >= items.length && { 'aria-hidden': true, inert: true })}
        >
          {renderItem(item as T, idx % items.length)}
        </div>
      ));
    } else {
      return items.map((item, idx) => (
        <div key={idx} className={cn('dndev-flex-shrink-0', itemClassName)}>
          {renderItem(item as T, idx)}
        </div>
      ));
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn('dndev-relative dndev-overflow-hidden', className)}
      data-marquee-pause-hover={pauseOnHover || undefined}
      data-marquee-pause-focus={pauseOnFocusWithin || undefined}
      role="region"
      aria-label={ariaLabel ?? translate('marquee.label')}
      aria-live={shouldAnimate && isVisible ? 'off' : 'polite'}
    >
      <Stack
        className="marquee-track"
        direction={isVertical ? 'column' : 'row'}
        align={!isVertical ? 'center' : undefined}
        gap={gap}
        data-marquee-track
        data-marquee-direction={isVertical ? 'vertical' : 'horizontal'}
        data-marquee-behavior={finalBehavior}
        data-marquee-reduced-motion={!shouldAnimate}
        style={withCssVars({
          '--marquee-duration':
            shouldAnimate && isVisible && contentOverflows
              ? `${cycleMs}ms`
              : '0ms',
          '--marquee-direction': getAnimationDirection(),
          '--marquee-distance': `${!isVertical && isRTL ? scrollDistance : -scrollDistance}px`,
          '--marquee-easing': EASING_VALUES[easing],
          animationPlayState:
            !shouldAnimate || !isVisible ? 'paused' : 'running',
        })}
      >
        {renderContent()}
      </Stack>
    </div>
  );
}

export default Marquee;
