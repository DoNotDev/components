// packages/components/src/atomic/Card/cover.tsx

/**
 * @fileoverview Card cover region
 * @description What a Card shows in its cover region, and how: image, shape, fit, hover view, loading.
 */

import type { CSSProperties, ReactNode, Ref } from 'react';

import type { MediaBackground } from '../../types';
import { isResponsiveImage, ResponsiveImg } from '../../utils/responsiveImage';
import type { ImageRenditions, ResponsiveImage } from '../../utils/responsiveImage';

/** An image cover: a URL, or a full + thumbnail pair (CRUD `Picture`). */
export type CardCoverImage = string | ResponsiveImage;

/**
 * A Card's cover with its settings. An app writes a look it repeats once and spreads it:
 *
 * ```tsx
 * const PACKSHOT = { aspect: '1 / 1', fit: 'contain', background: 'muted' } satisfies Partial<CardCover>;
 * <Card cover={{ ...PACKSHOT, image: product.images[0], alt: product.name }} />
 * ```
 *
 * `alt`, `fit`, `hover`, `renditions`, `eager` and `ref` apply to an image (URL or pair);
 * with a ReactNode the consumer owns the media element.
 */
export interface CardCover {
  /**
   * - `string` → a safe `<img>` (lazy, async-decoded, no-referrer).
   * - `{ fullUrl, thumbUrl }` (a CRUD `Picture`) → same `<img>`; phones (below 768px)
   *   download the thumbnail, larger screens the full image.
   * - `ReactNode` → passthrough (`<video>`, `<picture>`, …), fills the region via CSS. An
   *   empty fragment keeps the region of a record without an image.
   * - `null` / `undefined` → no cover region.
   */
  image: CardCoverImage | ReactNode;
  /** Alt text of the image. Empty (default) marks it as decorative. */
  alt?: string;
  /**
   * Aspect-ratio of the cover region (of the card itself when it has no body). Any valid
   * CSS aspect-ratio value.
   * @default '4 / 5'
   */
  aspect?: CSSProperties['aspectRatio'];
  /**
   * `'cover'` fills the region and crops (photography). `'contain'` shows the whole
   * image inside it (cut-out packshots, logos); pair with `background` for a fill behind it.
   * @default 'cover'
   */
  fit?: 'cover' | 'contain';
  /**
   * Background of the cover region, whatever the cover: visible where an image does not
   * fill it and behind a ReactNode. `'transparent'` paints nothing; the others fill with
   * the theme token of the same name. The reserved space (`aspect`) is unaffected.
   * @default 'transparent'
   */
  background?: MediaBackground;
  /** Second image crossfaded in on hover / keyboard focus (always `fit: 'cover'`). */
  hover?: CardCoverImage;
  /**
   * Pick the rendition of an image pair by displayed size x pixel ratio (`srcset` +
   * `sizes`) instead of by viewport, for the image and `hover` (see {@link ImageRenditions};
   * declared, not measured). Absent: thumbnail on phones, full above.
   */
  renditions?: ImageRenditions;
  /**
   * Load eagerly with high fetch priority. Above-the-fold cards only (hero tiles, first row).
   * @default false
   */
  eager?: boolean;
  /** Ref to the image's `<img>` (not the hover view), e.g. a {@link flyTo} source. */
  ref?: Ref<HTMLImageElement>;
}

/** Image pair for a URL (one rendition) or a {@link ResponsiveImage}. */
function toImage(image: CardCoverImage): ResponsiveImage {
  return typeof image === 'string' ? { fullUrl: image } : image;
}

/** The cover with its settings, also for the short form (an image or a node alone). */
export function toCardCover(
  cover: CardCover | CardCoverImage | ReactNode
): CardCover {
  return typeof cover === 'object' && cover !== null && 'image' in cover
    ? cover
    : { image: cover };
}

/**
 * Renders the card's cover region, flush to the card's rounded corners. With a body, the
 * region is sized by `aspect`; without one it fills the card, which owns the aspect-ratio.
 */
export function renderCardCover(
  {
    image: media,
    alt = '',
    aspect = '4 / 5',
    fit = 'cover',
    background = 'transparent',
    hover,
    renditions,
    eager = false,
    ref,
  }: CardCover,
  hasBody: boolean
): ReactNode {
  if (!media) return null;

  const image: CardCoverImage | null =
    typeof media === 'string' || isResponsiveImage(media) ? media : null;

  return (
    <div
      className="dndev-card-cover"
      data-has-body={hasBody ? 'true' : undefined}
      data-fit={fit}
      data-background={background}
      data-has-hover={image && hover ? 'true' : undefined}
      style={hasBody ? { aspectRatio: aspect } : {}}
    >
      {image ? (
        <ResponsiveImg
          ref={ref}
          renditions={renditions}
          image={toImage(image)}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="dndev-card-cover-media">{media as ReactNode}</div>
      )}
      {image && hover && (
        // Decorative second view (e.g. lifestyle shot behind a packshot):
        // revealed on hover / keyboard focus, hidden from assistive tech.
        <ResponsiveImg
          className="dndev-card-cover-hover"
          renditions={renditions}
          image={toImage(hover)}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
      )}
    </div>
  );
}
