// packages/components/src/atomic/DropdownMenu/nestedMenuOffsets.ts

/**
 * @fileoverview Offsets of a menu opened from inside a menu panel
 * @description A DropdownMenu whose trigger is a row of another menu panel (a header burger
 * panel, `.dndev-menu-content`) lines up on that panel's edge, not on the row inset by the
 * panel's padding; opened from the panel's last row it opens below the panel instead of
 * straddling its bottom edge.
 *
 * @version 0.1.0
 * @since 0.3.3
 * @author AMBROISE PARK Consulting
 */

/** Gap between a menu and what it opens from (Radix `sideOffset`, the primitive's default). */
export const MENU_SIDE_OFFSET = 4;

/** Radix positioning offsets of the menu content. */
export interface MenuOffsets {
  sideOffset: number;
  alignOffset: number;
}

/**
 * Offsets that align a menu on the menu panel its trigger sits in. `null` when the trigger is
 * not inside a menu panel or the menu is centred (the default positioning is then right).
 *
 * - `alignOffset`: minus the distance from the trigger's aligned edge (end or start, logical:
 *   mirrored in right-to-left) to the panel's same edge, so both edges line up.
 * - `sideOffset`: when only the panel's padding is below the trigger (its last row: less than a
 *   row's height), the menu opens `MENU_SIDE_OFFSET` below the panel's bottom edge; otherwise
 *   the default (the menu covers the rows below, as any dropdown).
 *
 * Client only: called from the open handler, never during render.
 *
 * @param trigger - The menu's trigger element
 * @param align - The menu content's alignment
 * @returns The offsets, or null for the default positioning
 */
export function nestedMenuOffsets(
  trigger: HTMLElement | null,
  align: 'start' | 'center' | 'end'
): MenuOffsets | null {
  const panel = trigger?.parentElement?.closest<HTMLElement>('.dndev-menu-content');
  if (!trigger || !panel || align === 'center') return null;
  const row = trigger.getBoundingClientRect();
  const box = panel.getBoundingClientRect();
  const rtl = getComputedStyle(trigger).direction === 'rtl';
  const atEnd = (align === 'end') !== rtl;
  const edgeGap = atEnd ? box.right - row.right : row.left - box.left;
  const belowGap = box.bottom - row.bottom;
  return {
    alignOffset: -Math.max(0, edgeGap),
    sideOffset:
      belowGap >= 0 && belowGap < row.height
        ? belowGap + MENU_SIDE_OFFSET
        : MENU_SIDE_OFFSET,
  };
}
