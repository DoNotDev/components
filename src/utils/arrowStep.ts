/**
 * @fileoverview Direction-aware arrow keys
 * @description One reading of ArrowLeft / ArrowRight for every component moved with them.
 *
 * @version 0.1.0
 * @since 0.3.8
 * @author AMBROISE PARK Consulting
 */

import type { KeyboardEvent } from 'react';

/**
 * Logical paging step of a physical arrow key: `1` (next) or `-1` (previous), `0` for
 * any other key. In RTL, ArrowLeft is next.
 */
export function arrowStep(e: KeyboardEvent<HTMLElement>): number {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return 0;
  const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
  return (e.key === 'ArrowRight') === rtl ? -1 : 1;
}
