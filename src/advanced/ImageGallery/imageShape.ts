// packages/components/src/advanced/ImageGallery/imageShape.ts

/**
 * @fileoverview Orientation-aware fit of the gallery's main frame
 * @description An `'auto'` image fills the frame (`cover`) unless that would hide more
 * than a third of it (a portrait photo in a landscape frame, a square one in 16:9): then
 * it is shown whole (`contain`).
 *
 * @version 0.1.0
 * @since 0.2.0
 * @author AMBROISE PARK Consulting
 */

/** Share of an image `cover` must keep visible; below it the image is shown whole. */
const MIN_COVER_VISIBLE = 2 / 3;

/**
 * Width / height of a CSS aspect ratio (`'16/9'`, `'16 / 9'`, `'1.5'`).
 *
 * @param value - The `aspectRatio` prop
 * @returns The ratio, `NaN` for a value that is not a number or a `W/H` pair
 */
export function parseRatio(value: string): number {
  const [width, height = '1'] = value.split('/');
  return Number(width) / Number(height);
}

/**
 * How an `'auto'` image fits the main frame: `cover` when it keeps at least two thirds
 * of the image visible, `contain` otherwise.
 *
 * @param imageRatio - Width / height of the image
 * @param frameRatio - Width / height of the frame ({@link parseRatio} of `aspectRatio`)
 * @returns The fit to render (`cover` for a frame ratio that is not a number, e.g. `'auto'`)
 *
 * @example
 * ```ts
 * autoFit(3 / 4, 16 / 9); // 'contain' (cover would show 42%)
 * autoFit(4 / 3, 16 / 9); // 'cover'   (cover shows 75%)
 * ```
 */
export function autoFit(
  imageRatio: number,
  frameRatio: number
): 'cover' | 'contain' {
  const visible = Math.min(imageRatio / frameRatio, frameRatio / imageRatio);
  return visible < MIN_COVER_VISIBLE ? 'contain' : 'cover';
}
