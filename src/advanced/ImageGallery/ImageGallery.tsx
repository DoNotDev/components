'use client';
// packages/components/src/advanced/ImageGallery/ImageGallery.tsx

/**
 * @fileoverview ImageGallery component
 * @description Image gallery: swipeable main view, arrows, keyboard navigation, a
 * one-row thumbnail strip and a full-screen zoomable lightbox. Bounded by the viewport.
 *
 * @version 0.3.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  KeyboardEvent,
  MouseEvent,
  ReactElement,
  Ref,
  SyntheticEvent,
} from 'react';
import { flushSync } from 'react-dom';

import Dialog from '../../atomic/Dialog';
import type { MediaBackground } from '../../types';
import { withCssVars } from '../../utils/cssVars';
import { handleImageError } from '../../utils/imageRetry';
import { useComponentTranslate } from '../../utils/translator';
import { GalleryArrows } from './GalleryArrows';
import { autoFit, parseRatio } from './imageShape';
import { LightboxViewer, prepareFrame } from './LightboxViewer';
import { blockContextMenu } from './protectImages';
import {
  arrowStep,
  isNearSlide,
  revealInStrip,
  scrollToSlide,
  useCurrentSlide,
} from './snapStrip';
import './ImageGallery.css';

/** Image source data for ImageGallery. */
export interface ImageData {
  fullUrl?: string;
  thumbUrl?: string;
  /** Per-image override of the gallery `fit` (e.g. `'contain'` for a cut-out packshot). */
  fit?: ImageFit;
}

/**
 * How an image fills the main frame. `'auto'` fills it unless that would hide more than a
 * third of the image (a portrait photo in a landscape frame): then it shows the whole
 * image, on the `background`. `'cover'` always crops to fill. `'contain'` always shows the
 * whole image, inset (a cut-out packshot). Thumbnails crop (`'contain'` excepted); the
 * lightbox always shows the whole image.
 */
export type ImageFit = 'auto' | 'cover' | 'contain';

/** Props for the ImageGallery component -- thumbnail strip with main image preview. */
export interface ImageGalleryProps {
  /** Array of images - can be objects with fullUrl/thumbUrl or plain strings */
  images: Array<ImageData | string>;
  /**
   * Aspect ratio of the main image, as a CSS ratio (`'16/9'`, `'1/1'`). Kept when the
   * viewport bounds the gallery: it then narrows (centred) instead of growing taller.
   * @default '16/9'
   */
  aspectRatio?: string;
  /**
   * Alt text prefix for images ("{prefix} 2 / 5", `gallery.imageOf`).
   * @default translated `gallery.image`
   */
  altPrefix?: string;
  /** Callback when image changes */
  onImageChange?: (index: number) => void;
  /**
   * Set to opt out of the full-size image dialog (no click-to-enlarge).
   * Omit for default behavior (lightbox on).
   */
  nobox?: boolean;
  /**
   * How images fill the main frame and thumbnails ({@link ImageFit}). Overridden per image
   * by `ImageData.fit`.
   * @default 'auto'
   */
  fit?: ImageFit;
  /**
   * Opt-in background behind the main stage and the contained thumbnails, visible
   * where an image does not fill its frame (shown whole, transparent cut-outs).
   * `'transparent'` paints nothing; `'muted'`, `'primary'`, `'secondary'` and
   * `'accent'` fill with the theme token of the same name. The reserved space
   * (`aspectRatio`) is unaffected.
   * @default 'transparent'
   */
  background?: MediaBackground;
  /**
   * Ref to the `<img>` of the image in view in the main frame (it moves with the current
   * slide), e.g. the source of a fly-to-cart ({@link flyTo}).
   */
  imageRef?: Ref<HTMLImageElement>;
  /**
   * Accessible name of the gallery region. Every built-in string is translated by the
   * component (`dndev:gallery.*`); pass one to override it.
   * @default translated `gallery.label`
   */
  label?: string;
  /**
   * Accessible name of the thumbnail strip.
   * @default translated `gallery.thumbnails`
   */
  thumbnailsLabel?: string;
  /**
   * Accessible name of the previous button (inline and lightbox).
   * @default translated `gallery.previous`
   */
  previousLabel?: string;
  /**
   * Accessible name of the next button (inline and lightbox).
   * @default translated `gallery.next`
   */
  nextLabel?: string;
  /**
   * Accessible name of a thumbnail (1-based).
   * @default (index) => translated `gallery.viewImage`
   */
  viewImageLabel?: (index: number) => string;
}

/** `view-transition-name` of the image morphing between the gallery and the lightbox. */
const MORPH_NAME = 'image-gallery-image';

/**
 * Whether open / close can morph: view transitions supported and motion allowed.
 * Same conditions as the CSS that turns the dialog's own fade off.
 */
function canMorph(): boolean {
  return (
    typeof document.startViewTransition === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Normalize image data to consistent format
 */
function normalizeImage(
  img: ImageData | string,
  fit: ImageFit
): {
  full: string;
  thumb: string;
  fit: ImageFit;
} {
  if (typeof img === 'string') {
    return { full: img, thumb: img, fit };
  }
  return {
    full: img.fullUrl || img.thumbUrl || '',
    thumb: img.thumbUrl || img.fullUrl || '',
    fit: img.fit ?? fit,
  };
}

/**
 * ImageGallery - Full-featured image gallery component
 *
 * Features:
 * - Main view swipes natively (CSS scroll-snap, browser-driven scrolling)
 * - Previous/Next buttons, keyboard navigation (← → Home End)
 * - Orientation-aware by default (`fit: 'auto'`): an image whose shape is far from the frame
 *   (a portrait photo in 16:9) is shown whole instead of cropped; the others fill the frame
 * - One-row thumbnail strip (swipe / scroll when it overflows; the selected one stays in view)
 * - Viewport-bounded: main image + thumbnail row never exceed the viewport height below the
 *   app header (`--header-height`) minus the page spacing (`--gap-lg` above and below); the
 *   gallery narrows and centres, keeping `aspectRatio`
 * - Lightbox on main image click (opt out with `nobox`): the image morphs into it and
 *   back (view transition); swipe to page, swipe up/down to close, pinch / double-tap /
 *   ctrl+wheel to zoom, drag to pan with momentum and elastic edges
 * - Main frame and lightbox show the full image at every screen size (the thumbnail is the
 *   instant placeholder under it and the strip's image); current and neighbouring images
 *   load eagerly, the rest lazily
 *
 * @example
 * ```tsx
 * <ImageGallery
 *   images={[
 *     { fullUrl: '/img1-full.jpg', thumbUrl: '/img1-thumb.jpg' },
 *     '/img2.jpg',
 *   ]}
 *   aspectRatio="16/9"
 * />
 * ```
 */
export function ImageGallery({
  images,
  aspectRatio = '16/9',
  altPrefix: altPrefixProp,
  onImageChange,
  nobox,
  fit = 'auto',
  background = 'transparent',
  imageRef,
  label: labelProp,
  thumbnailsLabel: thumbnailsLabelProp,
  previousLabel: previousLabelProp,
  nextLabel: nextLabelProp,
  viewImageLabel: viewImageLabelProp,
}: ImageGalleryProps): ReactElement {
  const translate = useComponentTranslate();
  const label = labelProp ?? translate('gallery.label');
  const thumbnailsLabel =
    thumbnailsLabelProp ?? translate('gallery.thumbnails');
  const previousLabel = previousLabelProp ?? translate('gallery.previous');
  const nextLabel = nextLabelProp ?? translate('gallery.next');
  const viewImageLabel =
    viewImageLabelProp ??
    ((index: number) => translate('gallery.viewImage', { index }));
  const altPrefix = altPrefixProp ?? translate('gallery.image');
  const imageAlt = (position: number) =>
    translate('gallery.imageOf', {
      prefix: altPrefix,
      index: position,
      total: images.length,
    });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const thumbnailsRef = useRef<HTMLDivElement>(null);
  const lightboxFrameRef = useRef<HTMLDivElement>(null);
  // Width / height of each 'auto' image (by full URL), known once a rendition loads.
  const [imageRatios, setImageRatios] = useState<Record<string, number>>({});
  const frameRatio = parseRatio(aspectRatio);

  /** Records an 'auto' image's ratio from a loaded rendition (either one: same shape). */
  const measureImage = (key: string, el: HTMLImageElement): void => {
    if (el.naturalWidth === 0) return;
    const ratio = el.naturalWidth / el.naturalHeight;
    setImageRatios((prev) =>
      prev[key] === ratio ? prev : { ...prev, [key]: ratio }
    );
  };

  const normalizedImages = useMemo(
    () => images.map((img) => normalizeImage(img, fit)),
    [images, fit]
  );
  const count = normalizedImages.length;
  const hasMultiple = count > 1;
  const clampedIndex = Math.min(selectedIndex, Math.max(count - 1, 0));

  // Clamp selectedIndex when images array shrinks
  useEffect(() => {
    if (count > 0 && selectedIndex >= count) {
      setSelectedIndex(count - 1);
    }
  }, [count, selectedIndex]);

  /** Updates the current index; reports it when it changed. */
  const commitIndex = (index: number): void => {
    if (index === clampedIndex) return;
    setSelectedIndex(index);
    onImageChange?.(index);
  };

  /** Navigation from buttons, keys, thumbnails and the lightbox. Wraps around. */
  const goToImage = (raw: number, instant = false): number => {
    const index = (raw + count) % count;
    commitIndex(index);
    if (stripRef.current) scrollToSlide(stripRef.current, index, instant);
    return index;
  };

  // Renditions already loaded before hydration fire no load event: measure them now.
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    normalizedImages.forEach((img, index) => {
      if (img.fit !== 'auto') return;
      for (const el of strip.children[index]?.querySelectorAll('img') ?? []) {
        if (el.complete) measureImage(img.full, el);
      }
    });
  }, [normalizedImages]);

  // Swipes / trackpad scrolls are native: the slide that is mostly visible is current.
  useCurrentSlide(stripRef, count, commitIndex);

  /**
   * Opens / closes the lightbox. With view transitions, the current image morphs:
   * gallery slide -> lightbox frame on open, back on close (whatever closes it: swipe,
   * background tap, close button, Esc). One element carries the name at a time.
   */
  const setLightbox = (open: boolean): void => {
    if (open === lightboxOpen) return;
    const slide = stripRef.current?.children[clampedIndex];
    const from = open ? slide : lightboxFrameRef.current;
    if (!canMorph() || !(from instanceof HTMLElement)) {
      setLightboxOpen(open);
      return;
    }
    from.style.viewTransitionName = MORPH_NAME;
    let to: HTMLElement | null = null;
    const transition = document.startViewTransition(async () => {
      from.style.viewTransitionName = '';
      flushSync(() => setLightboxOpen(open));
      const target = open ? lightboxFrameRef.current : slide;
      if (!(target instanceof HTMLElement)) return;
      if (open) await prepareFrame(target);
      target.style.viewTransitionName = MORPH_NAME;
      to = target;
    });
    void transition.finished.then(() => {
      if (to) to.style.viewTransitionName = '';
    });
  };

  const handleMainAreaClick = (e: MouseEvent<HTMLDivElement>): void => {
    if (nobox) return;
    if ((e.target as HTMLElement).closest('.image-gallery__nav')) return;
    setLightbox(true);
  };

  useEffect(() => {
    if (count === 0) setLightboxOpen(false);
  }, [count]);

  // The one-row thumbnail strip follows the selection (arrows, swipes, keys, lightbox).
  useEffect(() => {
    if (thumbnailsRef.current) revealInStrip(thumbnailsRef.current, clampedIndex);
  }, [clampedIndex]);

  useEffect(() => {
    if (nobox) setLightboxOpen(false);
  }, [nobox]);

  // Keyboard navigation; focus follows the selected thumbnail (tablist pattern).
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (!hasMultiple || lightboxOpen) return;
    const step = arrowStep(e);
    let target: number;
    if (step !== 0) target = clampedIndex + step;
    else if (e.key === 'Home') target = 0;
    else if (e.key === 'End') target = count - 1;
    else return;
    e.preventDefault();
    const thumbnail = thumbnailsRef.current?.children[goToImage(target)];
    if (thumbnail instanceof HTMLElement) thumbnail.focus();
  };

  if (count === 0) {
    return (
      <div
        className="image-gallery image-gallery--empty"
        style={{ aspectRatio }}
      >
        <span className="image-gallery__placeholder">{translate('gallery.empty')}</span>
      </div>
    );
  }

  return (
    <div
      className={`image-gallery${hasMultiple ? ' image-gallery--thumbnails' : ''}`}
      style={withCssVars({ '--image-gallery-ratio': aspectRatio })}
      onKeyDown={handleKeyDown}
      onContextMenu={blockContextMenu}
      tabIndex={0}
      role="region"
      aria-label={label}
      aria-roledescription={translate('carousel.roleDescription')}
    >
      {/* Main view */}
      <div
        className={`image-gallery__main${nobox ? '' : ' image-gallery__main--lightbox'}`}
        data-background={background}
        onClick={handleMainAreaClick}
      >
        <div ref={stripRef} className="image-gallery__strip">
          {normalizedImages.map((img, index) => {
            // Current and neighbours load now, so a swipe never reveals an empty slide.
            const loading = isNearSlide(index, clampedIndex, count)
              ? 'eager'
              : 'lazy';
            // First slide is the LCP candidate: fetch it first.
            const fetchPriority = index === 0 ? 'high' : undefined;
            // 'auto' fills the frame until a rendition tells the image's shape.
            const isAuto = img.fit === 'auto';
            const ratio = imageRatios[img.full];
            const slideFit = !isAuto
              ? img.fit
              : ratio === undefined
                ? 'cover'
                : autoFit(ratio, frameRatio);
            const onLoad = isAuto
              ? (e: SyntheticEvent<HTMLImageElement>) =>
                  measureImage(img.full, e.currentTarget)
              : undefined;
            return (
              <div
                key={index}
                className="image-gallery__slide"
                aria-hidden={index === clampedIndex ? undefined : true}
              >
                {/* Cached thumbnail under the full image: instant content while it loads.
                    Photos only: a contained cut-out (transparent) would show it through.
                    It takes the slide's fit, so it lies exactly under the full image. */}
                {img.fit !== 'contain' && img.full !== img.thumb && (
                  <img
                    src={img.thumb}
                    alt=""
                    className="image-gallery__slide-img image-gallery__slide-placeholder"
                    data-fit={slideFit}
                    data-auto={isAuto || undefined}
                    loading={loading}
                    fetchPriority={fetchPriority}
                    decoding="async"
                    draggable={false}
                    onLoad={onLoad}
                    onError={handleImageError}
                  />
                )}
                {/* The full image at every screen size: the main frame spans the
                    column, so a phone's thumbnail rendition would be upscaled (soft). */}
                <img
                  ref={index === clampedIndex ? imageRef : undefined}
                  src={img.full}
                  alt={imageAlt(index + 1)}
                  className="image-gallery__slide-img"
                  data-fit={slideFit}
                  data-auto={isAuto || undefined}
                  loading={loading}
                  fetchPriority={fetchPriority}
                  decoding="async"
                  draggable={false}
                  onLoad={onLoad}
                  onError={handleImageError}
                />
              </div>
            );
          })}
        </div>

        {hasMultiple && (
          <GalleryArrows
            onPrev={() => goToImage(clampedIndex - 1)}
            onNext={() => goToImage(clampedIndex + 1)}
            previousLabel={previousLabel}
            nextLabel={nextLabel}
          />
        )}
      </div>

      {/* Thumbnails */}
      {hasMultiple && (
        <div
          ref={thumbnailsRef}
          className="image-gallery__thumbnails"
          role="tablist"
          aria-label={thumbnailsLabel}
        >
          {normalizedImages.map((img, index) => (
            <button
              key={index}
              type="button"
              role="tab"
              aria-selected={index === clampedIndex}
              aria-label={viewImageLabel(index + 1)}
              className={`image-gallery__thumbnail ${
                index === clampedIndex
                  ? 'image-gallery__thumbnail--selected'
                  : ''
              }`}
              onClick={() => goToImage(index)}
            >
              <img
                src={img.thumb}
                alt=""
                className="image-gallery__thumbnail-image"
                data-fit={img.fit}
                data-background={background}
                draggable={false}
                onError={handleImageError}
              />
            </button>
          ))}
        </div>
      )}

      {!nobox && (
        <Dialog
          open={lightboxOpen}
          onOpenChange={setLightbox}
          showClose
          noSwipe
          className="image-gallery__lightbox"
        >
          <LightboxViewer
            images={normalizedImages}
            index={clampedIndex}
            onIndexChange={(index) => goToImage(index, true)}
            onClose={() => setLightbox(false)}
            imageAlt={imageAlt}
            previousLabel={previousLabel}
            nextLabel={nextLabel}
            frameRef={lightboxFrameRef}
          />
        </Dialog>
      )}
    </div>
  );
}

export default ImageGallery;
