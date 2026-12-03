'use client';
// packages/components/src/atomic/Floating/index.tsx

/**
 * @fileoverview Floating component
 * @description Container for one small control (a back link, a help button) that stays on
 * screen while the page scrolls, at a corner of the page content area. The control always
 * carries the theme's medium shadow (`--shadow-md`, RTL twin), so it reads as above the page.
 *
 * @version 0.2.0
 * @since 0.3.5
 * @author AMBROISE PARK Consulting
 */

import { useEffect, useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '../../utils/helpers';
import { PortalPrimitive } from '../Portal/PortalPrimitive';

import './Floating.css';

/** Corner of the page content area the control sits in (logical: `start` / `end` follow RTL). */
export type FloatingPlacement =
  'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';

/** Props for Floating. Other div attributes (`className`, `aria-*`, `id`, ...) go to the container. */
export interface FloatingProps extends HTMLAttributes<HTMLDivElement> {
  /** The control, composed by the app (Button, Link...). */
  children: ReactNode;
  /**
   * Corner the control sits in.
   * @default 'top-start'
   */
  placement?: FloatingPlacement;
  /**
   * Bottom placements only: render in place instead of portalling to `<body>`, so the control
   * is in the server HTML and hydrates with the page (no mount after hydration). Only for a
   * control the app mounts at the root of the page, outside any scrolling or `contain: layout`
   * ancestor (which would capture its `position: fixed`). Ignored by top placements (always in
   * place).
   * @default false
   */
  inPlace?: boolean;
}

/**
 * Container for one small control that stays on screen while the page scrolls. It is as
 * wide as its content; the rest of the page stays clickable. Layer `--z-header`, as
 * ActionBar: above the page, below sheets, modals, floating menus and toasts. No motion.
 * Not a landmark: give the control its own accessible name (visible text or `aria-label`).
 *
 * Top placements (`top-start`, `top-end`): in the page flow, `position: sticky`.
 * - Place it first in the page (first child of `PageContainer`, before the first `Section`).
 * - At rest: `--gap-md` above (below the header) and `--gap-md` below, then the page content:
 *   a ghost `Section` right after it drops its own top padding (Section.css), so the gap
 *   above the control and the gap to the Section's first line are both `--gap-md`, at every
 *   width. It takes its own space: nothing sits under it.
 * - While scrolling: sticks `--gap-md` below the top of the scroll container (the layout
 *   `<main>`, under the header), until the end of its parent (the page).
 * - Inline: the Section content gutter (`--section-gutter`: `--gap-md`, `--gap-lg` from 1024px); inside
 *   `PageContainer`, which already pads `--gap-md`, only the rest. Logical: RTL-aware.
 * - SSR: rendered in place, in the server HTML; hydrates without a mismatch, shifts nothing.
 *
 * Bottom placements (`bottom-start`, `bottom-end`): `position: fixed`, portalled to `<body>`
 * (a `contain: layout` or scrolling ancestor such as the layout `<main>` would otherwise
 * capture `position: fixed`); they take no space, so leave room at the end of the page.
 * - Block: `--gap-md` above the bottom edge, above the bottom safe area (iOS home indicator,
 *   with `viewport-fit=cover`), above a shown `ActionBar` (`--action-bar-height`) and above the
 *   footer row of the layout when it is fixed at the bottom of the screen (`--footer-row-height`,
 *   published by the `@donotdev/ui` layout; both add up).
 * - Inline: the Section gutter, after the sidebar on the start side (`--sidebar-width`),
 *   never inside the side safe areas.
 * - SSR: renders nothing on the server and on the hydration render (the portal needs
 *   `document`); mounts right after hydration. Fixed, so its arrival shifts no layout. With
 *   `inPlace` it is not portalled: rendered in the server HTML and hydrated with the page (mount
 *   it at the root of the page, outside any scrolling or `contain: layout` ancestor).
 * - Focus never hidden under it (WCAG 2.2 SC 2.4.12 Focus Not Obscured (Enhanced), technique
 *   C43): while mounted, the tallest bottom control's height plus twice `--gap-md` (its offset
 *   from the bottom, and a clearance so the focus ring stays visible too) is set as
 *   `--floating-block-end-size` on `<html>` (ResizeObserver; removed on unmount), and the layout
 *   `<main>` adds it to its `scroll-padding-block-end`, so an element focused by the keyboard
 *   scrolls into view above the control. A custom scroll container outside DnDevLayout
 *   reserves it the same way.
 * - Inline reserve: the widest `bottom-end` / `bottom-start` control's width plus `--gap-md` is
 *   set as `--floating-inline-end-size` / `--floating-inline-start-size` on `<html>` (removed
 *   when none), so a bar stuck to the screen bottom (EntityFormRenderer's button row) keeps its
 *   controls clear of it.
 *
 * @component
 * @example
 * ```tsx
 * <PageContainer>
 *   <Floating placement="top-start">
 *     <Button variant="outline" onClick={() => navigate('/catalogue')}>
 *       {t('catalogue.back')}
 *     </Button>
 *   </Floating>
 *   <Section>...</Section>
 * </PageContainer>
 * ```
 */
/** `<html>` property: block size the bottom controls cover (see Floating, C43). */
const BLOCK_END_SIZE_VAR = '--floating-block-end-size';
/** `<html>` properties: inline size the bottom-end / bottom-start controls cover. */
const INLINE_END_SIZE_VAR = '--floating-inline-end-size';
const INLINE_START_SIZE_VAR = '--floating-inline-start-size';
const BOTTOM_SELECTOR = ".dndev-floating-control[data-placement^='bottom']";

/** Sets `name` on `<html>` to `value`, or removes it when `size` is 0. */
function publish(name: string, size: number, value: string) {
  const rootStyle = document.documentElement.style;
  if (size) rootStyle.setProperty(name, value);
  else rootStyle.removeProperty(name);
}

/** Publishes the space the mounted bottom controls cover (the DOM is the source of truth: no registry). */
function publishBlockEndSize() {
  let tallest = 0;
  let widestEnd = 0;
  let widestStart = 0;
  for (const control of document.querySelectorAll<HTMLElement>(BOTTOM_SELECTOR)) {
    tallest = Math.max(tallest, control.offsetHeight);
    if (control.dataset.placement === 'bottom-end') widestEnd = Math.max(widestEnd, control.offsetWidth);
    else widestStart = Math.max(widestStart, control.offsetWidth);
  }
  publish(BLOCK_END_SIZE_VAR, tallest, `calc(${tallest}px + 2 * var(--gap-md))`);
  publish(INLINE_END_SIZE_VAR, widestEnd, `calc(${widestEnd}px + var(--gap-md))`);
  publish(INLINE_START_SIZE_VAR, widestStart, `calc(${widestStart}px + var(--gap-md))`);
}

function Floating({
  children,
  placement = 'top-start',
  inPlace = false,
  className,
  ...props
}: FloatingProps) {
  const bottom = placement === 'bottom-start' || placement === 'bottom-end';
  const [element, setElement] = useState<HTMLDivElement | null>(null);

  // Bottom placements: reserve their height for keyboard focus scrolling (C43, see above).
  useEffect(() => {
    if (!bottom || !element) return;
    const observer = new ResizeObserver(publishBlockEndSize);
    observer.observe(element);
    // Runs after the commit: the control has left the DOM (or is no longer at the bottom).
    return () => {
      observer.disconnect();
      publishBlockEndSize();
    };
  }, [bottom, element]);

  const container = (
    <div
      ref={bottom ? setElement : undefined}
      {...props}
      className={cn('dndev-floating-control', className)}
      data-placement={placement}
    >
      {children}
    </div>
  );

  if (!bottom || inPlace) return container;

  return <PortalPrimitive asChild>{container}</PortalPrimitive>;
}

export default Floating;
