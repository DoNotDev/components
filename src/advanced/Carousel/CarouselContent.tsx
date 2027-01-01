'use client';

/**
 * @fileoverview Carousel Component
 * @description Premium carousel component with advanced features including autoplay, transitions, and accessibility
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { ChevronLeft, ChevronRight, Play, Pause } from 'lucide-react';
import {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  type ReactNode,
  type TouchEvent,
  type TransitionEvent,
  type KeyboardEvent,
  type ReactElement,
  memo,
} from 'react';

import Stack from '../../atomic/Stack';
import { withCssVars } from '../../utils/cssVars';
import { addEventListener } from '../../utils/eventListener';
import { cn } from '../../utils/helpers';
import { observeElement } from '../../utils/intersectionObserver';
import { isRTLLanguage } from '../../utils/rtl';
import { useComponentTranslate } from '../../utils/translator';

import './Carousel.css';

/**
 * Carousel props interface
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export interface CarouselProps<T = unknown> {
  /** Array of data items to render */
  items: T[];

  /** Function to render each item */
  renderItem: (item: T, index: number, isActive: boolean) => ReactNode;

  /** Optional className for the container */
  className?: string;

  /** Optional className for individual slides */
  slideClassName?: string;

  /** Whether to show navigation arrows */
  showArrows?: boolean;

  /** Whether to show scroll indicators (dots) */
  showDots?: boolean;

  /** Whether to show progress bar */
  showProgress?: boolean;

  /**
   * Whether to enable autoplay. Stops while the pointer or keyboard focus is inside,
   * and never runs under `prefers-reduced-motion: reduce`.
   * @default false
   */
  autoplay?: boolean;

  /** Autoplay interval in milliseconds */
  autoplayInterval?: number;

  /** Transition type */
  transition?: 'slide' | 'fade' | 'scale' | 'parallax';

  /**
   * Whether to loop infinitely (clones the edge slides; they come first in the server HTML).
   * @default false
   */
  infinite?: boolean;

  /**
   * Slides visible at once — static or responsive per breakpoint:
   * - number: fixed count at all breakpoints
   * - [number x4]: [mobile, tablet, laptop, desktop]
   * @default 1
   * @example 3 - always 3 slides
   * @example [1, 2, 3, 4] - responsive
   */
  slidesToShow?: number | [number, number, number, number];

  /** Gap between slides
   * @default 'none'
   */
  gap?: 'none' | 'tight' | 'medium' | 'large';

  /** Whether to enable swipe gestures */
  swipeable?: boolean;

  /** Whether to enable momentum scrolling */
  momentum?: boolean;

  /** Callback when active slide changes */
  onActiveChange?: (index: number) => void;

  /** Callback when slide is clicked */
  onSlideClick?: (item: T, index: number) => void;

  /** Optional unique key extractor */
  keyExtractor?: (item: T, index: number) => string | number;

  /**
   * Accessible name of the carousel region (WAI-ARIA carousel pattern).
   * @default translated `carousel.label`
   */
  'aria-label'?: string;

  /** Accessible name of the previous button @default translated `carousel.previous` */
  previousLabel?: string;

  /** Accessible name of the next button @default translated `carousel.next` */
  nextLabel?: string;

  /** Accessible name of the play button @default translated `carousel.play` */
  playLabel?: string;

  /** Accessible name of the pause button @default translated `carousel.pause` */
  pauseLabel?: string;

  /**
   * Slide name, also announced on slide change (1-based).
   * @default (current, total) => translated `carousel.slide`
   */
  slideLabel?: (current: number, total: number) => string;

  /**
   * Accessible name of a dot (1-based).
   * @default (index) => translated `carousel.goToSlide`
   */
  goToSlideLabel?: (index: number) => string;

  /** Text shown when `items` is empty @default translated `carousel.empty` */
  emptyLabel?: string;

  /** Accessible name of the loading placeholder @default translated `carousel.loading` */
  loadingLabel?: string;

  /** Whether to pause autoplay on hover */
  pauseOnHover?: boolean;

  /** Whether to pause autoplay when not visible */
  pauseOnInvisible?: boolean;

  /** Whether to show play/pause button (only when autoplay is enabled) */
  showPlayPause?: boolean;

  /** Whether to enable lazy loading */
  lazy?: boolean;

  /** Preload distance for lazy loading */
  preloadDistance?: number;
}

/** Imperative handle for controlling the Carousel programmatically. */
export interface CarouselRef {
  goToSlide: (index: number) => void;
  goToNext: () => void;
  goToPrevious: () => void;
  play: () => void;
  pause: () => void;
  getCurrentIndex: () => number;
}

/** Controls are hidden until hovered; keyboard focus reveals them too (WCAG 2.4.7). */
const revealControl = (e: { currentTarget: HTMLElement }) => {
  e.currentTarget.style.opacity = '1';
};

const SPRING_TENSION = 0.3;
const SPRING_FRICTION = 0.8;

const SLIDE_DURATION_MS = 300;

/** Finger travel that changes the slide without a flick. */
const SWIPE_THRESHOLD_PX = 50;

function CarouselComponent<T = unknown>({
  items,
  renderItem,
  className,
  slideClassName,
  showArrows = true,
  showDots = false,
  showProgress = true,
  autoplay = false,
  autoplayInterval = 5000,
  transition = 'slide',
  infinite = false,
  slidesToShow = 1,
  gap = 'none',
  swipeable = true,
  momentum = true,
  onActiveChange,
  onSlideClick,
  keyExtractor,
  'aria-label': ariaLabelProp,
  previousLabel: previousLabelProp,
  nextLabel: nextLabelProp,
  playLabel: playLabelProp,
  pauseLabel: pauseLabelProp,
  slideLabel: slideLabelProp,
  goToSlideLabel: goToSlideLabelProp,
  emptyLabel: emptyLabelProp,
  pauseOnHover = true,
  showPlayPause = true,
  lazy = false,
  preloadDistance = 1,
}: CarouselProps<T>) {
  const translate = useComponentTranslate();
  const ariaLabel = ariaLabelProp ?? translate('carousel.label');
  const previousLabel = previousLabelProp ?? translate('carousel.previous');
  const nextLabel = nextLabelProp ?? translate('carousel.next');
  const playLabel = playLabelProp ?? translate('carousel.play');
  const pauseLabel = pauseLabelProp ?? translate('carousel.pause');
  const emptyLabel = emptyLabelProp ?? translate('carousel.empty');
  const slideLabel =
    slideLabelProp ??
    ((current: number, total: number) =>
      translate('carousel.slide', { current, total }));
  const goToSlideLabel =
    goToSlideLabelProp ??
    ((index: number) => translate('carousel.goToSlide', { index }));
  const slidesPerBreakpoint: [number, number, number, number] = Array.isArray(
    slidesToShow
  )
    ? slidesToShow
    : [slidesToShow, slidesToShow, slidesToShow, slidesToShow];
  const [mobileSlides, tabletSlides, laptopSlides, desktopSlides] =
    slidesPerBreakpoint;
  const maxSlides = Math.max(...slidesPerBreakpoint);
  const loop = infinite && items.length > maxSlides;
  const cloneCount = loop ? Math.max(maxSlides, 2) : 0;

  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoplay);
  const [isPaused, setIsPaused] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [isVisible, setIsVisible] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({ startX: 0, deltaX: 0, startTime: 0, velocity: 0 });
  const autoplayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [state, setState] = useState<'idle' | 'transitioning'>('idle');

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    return addEventListener<MediaQueryListEvent>(
      mediaQuery,
      'change',
      handleChange
    );
  }, []);

  const [currentSlides, setCurrentSlides] = useState(mobileSlides);

  useLayoutEffect(() => {
    const queries = [
      { mq: window.matchMedia('(min-width: 1440px)'), value: desktopSlides },
      { mq: window.matchMedia('(min-width: 1024px)'), value: laptopSlides },
      { mq: window.matchMedia('(min-width: 768px)'), value: tabletSlides },
    ];

    const resolve = () => {
      for (const { mq, value } of queries) {
        if (mq.matches) {
          setCurrentSlides(value);
          return;
        }
      }
      setCurrentSlides(mobileSlides);
    };

    resolve();
    const cleanups = queries.map(({ mq }) => {
      const handler = () => resolve();
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    });

    return () => cleanups.forEach((fn) => fn());
  }, [mobileSlides, tabletSlides, laptopSlides, desktopSlides]);

  const circularItems = useMemo(() => {
    if (!loop) return items;

    const beforeClones = items.slice(-cloneCount);
    const afterClones = items.slice(0, cloneCount);

    return [...beforeClones, ...items, ...afterClones];
  }, [items, loop, cloneCount]);

  const slideWidth = useMemo(() => {
    return 100 / currentSlides;
  }, [currentSlides]);

  const activeOffset = Math.ceil(currentSlides / 2) - 1;

  const maxIndex = Math.max(0, items.length - currentSlides);

  /** Track position of a logical index: after the clones when looping, else clamped to a full view. */
  const trackPosition = useCallback(
    (index: number) =>
      loop ? index + cloneCount : Math.max(0, Math.min(index, maxIndex)),
    [loop, cloneCount, maxIndex]
  );

  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;

  /** Horizontal shift (%) that shows a track position: the track runs to the left in RTL. */
  const trackOffset = useCallback(
    (position: number) => position * slideWidth * (isRTLLanguage() ? 1 : -1),
    [slideWidth]
  );

  const stopMotion = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    if (transitionTimerRef.current !== null)
      clearTimeout(transitionTimerRef.current);
    rafRef.current = null;
    transitionTimerRef.current = null;
  }, []);

  /** Shows a slide at once, at its own place (never at its clone's), and ends any motion. */
  const placeTrack = useCallback(
    (index: number) => {
      stopMotion();
      setState('idle');
      const track = trackRef.current;
      if (!track) return;
      track.style.transition = 'none';
      track.style.opacity = '';
      track.style.transform = `translateX(${trackOffset(trackPosition(index))}%)`;
    },
    [stopMotion, trackOffset, trackPosition]
  );

  const lastIndex = loop ? items.length - 1 : maxIndex;
  useLayoutEffect(() => {
    const index = Math.min(currentIndexRef.current, lastIndex);
    if (index !== currentIndexRef.current) setCurrentIndex(index);
    placeTrack(index);
  }, [lastIndex, placeTrack]);

  const getRealIndex = useCallback(
    (index: number) => {
      if (!loop) return index;
      return (
        (((index - cloneCount) % items.length) + items.length) % items.length
      );
    },
    [loop, items.length, cloneCount]
  );

  const isVisibleRef = useRef(isVisible);
  isVisibleRef.current = isVisible;

  /** Springs the track from where the finger left it to `position`, then rests on `index`. */
  const animateWithSpring = useCallback(
    (
      track: HTMLDivElement,
      position: number,
      index: number,
      velocity: number
    ) => {
      stopMotion();
      const target = trackOffset(position);
      let current =
        parseFloat(track.style.transform.replace('translateX(', '')) || 0;
      let currentVelocity = velocity;
      const startTime = Date.now();

      const animate = () => {
        const deltaTime = (Date.now() - startTime) / 1000;
        const displacement = current - target;
        currentVelocity +=
          (-SPRING_TENSION * displacement - SPRING_FRICTION * currentVelocity) *
          deltaTime;
        current += currentVelocity * deltaTime;

        const settled =
          Math.abs(displacement) <= 0.1 && Math.abs(currentVelocity) <= 0.1;
        if (settled || !isVisibleRef.current) {
          placeTrack(index);
          return;
        }
        track.style.transform = `translateX(${current}%)`;
        rafRef.current = requestAnimationFrame(animate);
      };

      rafRef.current = requestAnimationFrame(animate);
    },
    [stopMotion, trackOffset, placeTrack]
  );

  const applyTransitionEffect = useCallback(
    (track: HTMLDivElement, translateX: number) => {
      const slideTransition = `transform ${SLIDE_DURATION_MS}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
      const atHalfTime = (apply: () => void) => {
        transitionTimerRef.current = setTimeout(() => {
          transitionTimerRef.current = null;
          apply();
        }, SLIDE_DURATION_MS / 2);
      };

      switch (transition) {
        case 'fade':
          track.style.transition = `opacity ${SLIDE_DURATION_MS}ms ease-in-out`;
          track.style.opacity = '0';
          atHalfTime(() => {
            track.style.transform = `translateX(${translateX}%)`;
            track.style.opacity = '1';
          });
          break;

        case 'scale':
          track.style.transition = slideTransition;
          track.style.transform = `translateX(${translateX}%) scale(0.95)`;
          atHalfTime(() => {
            track.style.transform = `translateX(${translateX}%) scale(1)`;
          });
          break;

        case 'parallax':
          track.style.transition = slideTransition;
          track.style.transform = `translateX(${translateX}%)`;
          Array.from(track.children).forEach((slide, index) => {
            const parallaxOffset =
              (index - Math.abs(translateX) / slideWidth) * 0.1;
            (slide as HTMLElement).style.transform =
              `translateX(${parallaxOffset}%)`;
          });
          break;

        default:
          track.style.transition = slideTransition;
          track.style.transform = `translateX(${translateX}%)`;
          break;
      }
    },
    [transition, slideWidth]
  );

  /** Makes a slide the current one. `null` when it already is. */
  const selectSlide = useCallback(
    (targetIndex: number) => {
      const position = trackPosition(targetIndex);
      const index = loop
        ? ((targetIndex % items.length) + items.length) % items.length
        : position;
      if (index === currentIndex) return null;
      setCurrentIndex(index);
      onActiveChange?.(index);
      return { index, position };
    },
    [loop, trackPosition, items.length, currentIndex, onActiveChange]
  );

  const goToSlide = useCallback(
    (targetIndex: number) => {
      const track = trackRef.current;
      if (!track || state !== 'idle' || !isVisible) return;

      const selected = selectSlide(targetIndex);
      if (!selected) return;

      if (prefersReducedMotion) {
        placeTrack(selected.index);
        return;
      }
      stopMotion();
      setState('transitioning');
      applyTransitionEffect(track, trackOffset(selected.position));
    },
    [
      state,
      isVisible,
      selectSlide,
      prefersReducedMotion,
      placeTrack,
      stopMotion,
      applyTransitionEffect,
      trackOffset,
    ]
  );

  const goToNext = useCallback(() => {
    goToSlide(currentIndex + 1);
  }, [currentIndex, goToSlide]);

  const goToPrevious = useCallback(() => {
    goToSlide(currentIndex - 1);
  }, [currentIndex, goToSlide]);

  const play = useCallback(() => {
    setIsPlaying(true);
  }, []);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (
      !isPlaying ||
      isPaused ||
      hasFocus ||
      prefersReducedMotion ||
      !isVisible ||
      items.length <= 1
    )
      return;

    autoplayRef.current = setTimeout(() => {
      goToNext();
    }, autoplayInterval);

    return () => {
      if (autoplayRef.current) {
        clearTimeout(autoplayRef.current);
      }
    };
  }, [
    isPlaying,
    isPaused,
    hasFocus,
    prefersReducedMotion,
    isVisible,
    state,
    currentIndex,
    goToNext,
    autoplayInterval,
    items.length,
  ]);

  useEffect(() => {
    if (!containerRef.current) return;

    const cleanup = observeElement(
      containerRef.current,
      (entry) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );

    return cleanup;
  }, []);

  useEffect(() => stopMotion, [stopMotion]);

  const shouldLoadSlide = (index: number) => {
    if (!lazy) return true;
    const ahead = index - currentIndex;
    const loaded = (distance: number) =>
      distance >= -preloadDistance && distance < currentSlides + preloadDistance;
    return (
      loaded(ahead) ||
      (loop && (loaded(ahead + items.length) || loaded(ahead - items.length)))
    );
  };

  const handleTouchStart = (e: TouchEvent) => {
    const touch = e.touches[0];
    if (!swipeable || state !== 'idle' || !touch) return;

    placeTrack(currentIndex);
    dragRef.current = {
      startX: touch.clientX,
      deltaX: 0,
      startTime: Date.now(),
      velocity: 0,
    };
    setIsDragging(true);
  };

  const handleTouchMove = (e: TouchEvent) => {
    const touch = e.touches[0];
    if (!isDragging || !touch) return;

    const drag = dragRef.current;
    const deltaX = touch.clientX - drag.startX;
    const deltaTime = Date.now() - drag.startTime;
    drag.deltaX = deltaX;
    drag.velocity = deltaTime > 0 ? deltaX / deltaTime : 0;

    const track = trackRef.current;
    if (!track || Math.abs(deltaX) <= 10) return;

    const dragPercent =
      (deltaX / (containerRef.current?.clientWidth || 1)) * 100;
    const resistance = Math.min(Math.abs(deltaX) / 200, 0.8);
    track.style.transform = `translateX(${trackOffset(trackPosition(currentIndex)) + dragPercent * (1 - resistance)}%)`;
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const { deltaX, velocity } = dragRef.current;
    const flicked = momentum && Math.abs(velocity) > 0.5;
    const isRTL = isRTLLanguage();
    const swipedIndex =
      (flicked ? velocity : deltaX) > 0 !== isRTL
        ? currentIndex - 1
        : currentIndex + 1;
    const track = trackRef.current;
    const selected =
      flicked || Math.abs(deltaX) > SWIPE_THRESHOLD_PX
        ? selectSlide(swipedIndex)
        : null;
    const index = selected?.index ?? currentIndex;

    if (!track || prefersReducedMotion) {
      placeTrack(index);
    } else if (selected && !flicked) {
      setState('transitioning');
      applyTransitionEffect(track, trackOffset(selected.position));
    } else if (momentum) {
      animateWithSpring(
        track,
        selected?.position ?? trackPosition(index),
        index,
        velocity * 100
      );
    } else {
      placeTrack(index);
    }
  };

  /** The browser took the touch over (page scroll): the slide goes back to its place. */
  const handleTouchCancel = () => {
    if (!isDragging) return;
    setIsDragging(false);
    placeTrack(currentIndex);
  };

  const handleTransitionEnd = (e: TransitionEvent) => {
    if (e.target !== e.currentTarget) return;
    placeTrack(currentIndex);
  };

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.target !== e.currentTarget) return;
      const isRTL = isRTLLanguage();

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          isRTL ? goToNext() : goToPrevious();
          break;
        case 'ArrowRight':
          e.preventDefault();
          isRTL ? goToPrevious() : goToNext();
          break;
        case 'Home':
          e.preventDefault();
          goToSlide(0);
          break;
        case 'End':
          e.preventDefault();
          goToSlide(items.length - 1);
          break;
        case ' ':
          if (!autoplay) return;
          e.preventDefault();
          isPlaying ? pause() : play();
          break;
      }
    },
    [
      goToNext,
      goToPrevious,
      goToSlide,
      items.length,
      isPlaying,
      play,
      pause,
      autoplay,
    ]
  );

  const firstVisible = trackPosition(currentIndex);
  const autoplayRunning = isPlaying && !isPaused && !hasFocus;

  if (!items || items.length === 0) {
    return (
      <Stack
        align="center"
        justify="center"
        className={cn('dndev-relative', className)}
      >
        <div style={{ color: 'var(--muted-foreground)' }}>
          {emptyLabel}
        </div>
      </Stack>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn('dndev-relative dndev-overflow-hidden', className)}
      style={withCssVars({
        outline: 'none',
        '--carousel-slides-mobile': mobileSlides,
        '--carousel-slides-tablet': tabletSlides,
        '--carousel-slides-laptop': laptopSlides,
        '--carousel-slides-desktop': desktopSlides,
      })}
      onMouseEnter={() => pauseOnHover && setIsPaused(true)}
      onMouseLeave={() => pauseOnHover && setIsPaused(false)}
      onFocus={() => setHasFocus(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setHasFocus(false);
      }}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-roledescription={translate('carousel.roleDescription')}
      aria-label={ariaLabel}
    >
      <div className="dndev-overflow-hidden">
        <div
          ref={trackRef}
          className={cn(
            'dndev-flex dndev-carousel-track',
            isDragging && 'dndev-pointer-events-none',
            state === 'transitioning' && 'dndev-pointer-events-none'
          )}
          style={{
            cursor: isDragging ? 'grabbing' : undefined,
          }}
          onTransitionEnd={handleTransitionEnd}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchCancel}
        >
          {circularItems.map((item, index) => {
            const realIndex = getRealIndex(index);
            const offscreen =
              mounted &&
              items.length > currentSlides &&
              (index < firstVisible || index >= firstVisible + currentSlides);
            const isActive =
              realIndex === (currentIndex + activeOffset) % items.length;
            const shouldLoad = shouldLoadSlide(realIndex);

            return (
              <div
                key={
                  keyExtractor && index === realIndex + cloneCount
                    ? keyExtractor(item, realIndex)
                    : `slide-${index}`
                }
                className={cn('dndev-carousel-slide', slideClassName)}
                data-gap={gap !== 'none' ? gap : undefined}
                style={{
                  opacity: shouldLoad ? 1 : 0,
                }}
                role="group"
                aria-roledescription={translate('carousel.slideRoleDescription')}
                aria-label={slideLabel(realIndex + 1, items.length)}
                inert={offscreen || undefined}
                onClick={() => onSlideClick?.(item, realIndex)}
              >
                {shouldLoad && renderItem(item, realIndex, isActive)}
              </div>
            );
          })}
        </div>
      </div>

      {showArrows && items.length > 1 && (
        <>
          <button
            className="dndev-absolute dndev-z-breadcrumbs dndev-flex dndev-items-center dndev-justify-center"
            style={{
              insetInlineStart: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '2.5rem',
              height: '2.5rem',
              opacity: 0,
              transition: 'opacity var(--dur-normal)',
              borderRadius: '9999px',
              backgroundColor: 'rgb(from var(--background) r g b / 0.8)',
              border: '1px solid var(--border)',
              outline: 'none',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor =
                'rgb(from var(--background) r g b / 0.9)';
              e.currentTarget.style.opacity = '1';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor =
                'rgb(from var(--background) r g b / 0.8)';
            }}
            onFocus={revealControl}
            onClick={goToPrevious}
            type="button"
            aria-label={previousLabel}
          >
            <ChevronLeft
              style={{
                width: 'var(--icon-md)',
                height: 'var(--icon-md)',
                color: 'var(--foreground)',
              }}
            />
          </button>
          <button
            className="dndev-absolute dndev-z-breadcrumbs dndev-flex dndev-items-center dndev-justify-center"
            style={{
              insetInlineEnd: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '2.5rem',
              height: '2.5rem',
              opacity: 0,
              transition: 'opacity var(--dur-normal)',
              borderRadius: '9999px',
              backgroundColor: 'rgb(from var(--background) r g b / 0.8)',
              border: '1px solid var(--border)',
              outline: 'none',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor =
                'rgb(from var(--background) r g b / 0.9)';
              e.currentTarget.style.opacity = '1';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor =
                'rgb(from var(--background) r g b / 0.8)';
            }}
            onFocus={revealControl}
            onClick={goToNext}
            type="button"
            aria-label={nextLabel}
          >
            <ChevronRight
              style={{
                width: 'var(--icon-md)',
                height: 'var(--icon-md)',
                color: 'var(--foreground)',
              }}
            />
          </button>
        </>
      )}

      {autoplay && showPlayPause && (
        <button
          className="dndev-absolute dndev-z-breadcrumbs dndev-flex dndev-items-center dndev-justify-center"
          style={{
            insetBlockStart: 'var(--gap-md)',
            insetInlineEnd: 'var(--gap-md)',
            width: '2rem',
            height: '2rem',
            opacity: 0,
            transition: 'opacity var(--dur-normal)',
            borderRadius: '9999px',
            backgroundColor: 'rgb(from var(--background) r g b / 0.8)',
            border: '1px solid var(--border)',
            outline: 'none',
          }}
          type="button"
          onFocus={revealControl}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor =
              'rgb(from var(--background) r g b / 0.9)';
            e.currentTarget.style.opacity = '1';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor =
              'rgb(from var(--background) r g b / 0.8)';
          }}
          onClick={() => (isPlaying ? pause() : play())}
          aria-label={isPlaying ? pauseLabel : playLabel}
        >
          {isPlaying ? (
            <Pause
              style={{
                width: 'var(--icon-md)',
                height: 'var(--icon-md)',
                color: 'var(--foreground)',
              }}
            />
          ) : (
            <Play
              style={{
                width: 'var(--icon-md)',
                height: 'var(--icon-md)',
                color: 'var(--foreground)',
              }}
            />
          )}
        </button>
      )}

      {showDots && items.length > 1 && (
        <div
          className="dndev-absolute dndev-flex dndev-gap-sm dndev-z-breadcrumbs"
          style={{
            bottom: '1rem',
            insetInlineStart: '50%',
            transform: 'translateX(-50%)',
          }}
        >
          {items.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-current={index === currentIndex || undefined}
              style={{
                width: index === currentIndex ? '1.5rem' : '0.5rem',
                height: '0.5rem',
                borderRadius: '9999px',
                transition: 'all 0.3s',
                outline: 'none',
                backgroundColor:
                  index === currentIndex
                    ? 'var(--foreground)'
                    : 'rgb(from var(--foreground) r g b / 0.3)',
              }}
              onMouseEnter={(e) => {
                if (index !== currentIndex) {
                  e.currentTarget.style.backgroundColor =
                    'rgb(from var(--foreground) r g b / 0.5)';
                }
              }}
              onMouseLeave={(e) => {
                if (index !== currentIndex) {
                  e.currentTarget.style.backgroundColor =
                    'rgb(from var(--foreground) r g b / 0.3)';
                }
              }}
              onClick={() => goToSlide(index)}
              aria-label={goToSlideLabel(index + 1)}
            />
          ))}
        </div>
      )}

      {showProgress && autoplay && (
        <div
          className="dndev-absolute"
          style={{
            bottom: 0,
            insetInlineStart: 0,
            insetInlineEnd: 0,
            height: '0.25rem',
            backgroundColor: 'rgb(from var(--foreground) r g b / 0.2)',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${((currentIndex + 1) / items.length) * 100}%`,
              backgroundColor: 'var(--foreground)',
              transition: 'width 0.1s linear',
            }}
          />
        </div>
      )}

      <div
        className="dndev-sr-only"
        aria-live={autoplayRunning ? 'off' : 'polite'}
        aria-atomic="true"
      >
        {slideLabel(currentIndex + 1, items.length)}
      </div>
    </div>
  );
}

const MemoCarousel = memo(CarouselComponent);
MemoCarousel.displayName = 'Carousel';
// why: memo() erases the generic T; re-assert the generic call signature
const Carousel = MemoCarousel as <T = unknown>(
  props: CarouselProps<T>
) => ReactElement;

export default Carousel;
