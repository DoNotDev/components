'use client';
// packages/components/src/atomic/Sheet/SheetPrimitive.tsx

/**
 * @fileoverview Sheet component
 * @description Accessible sheet (side panel) component built on Radix UI primitives
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import * as SheetPrimitive from '@radix-ui/react-dialog';
import { Suspense } from 'react';
import type { ComponentProps, HTMLAttributes, Ref } from 'react';

import { cn } from '../../utils/helpers';

const SheetPrimitiveRoot = SheetPrimitive.Root;
const SheetTriggerPrimitive = SheetPrimitive.Trigger;
const SheetClosePrimitive = SheetPrimitive.Close;
const SheetPortalPrimitive = SheetPrimitive.Portal;

const SheetOverlayPrimitive = ({
  className,
  ...props
}: ComponentProps<typeof SheetPrimitive.Overlay>) => (
  <SheetPrimitive.Overlay className={cn(className)} {...props} />
);

/** Radix's documented opt-out of dismissing on an outside interaction. */
const keepOpen = (event: Event) => event.preventDefault();

/**
 * Sheet content (Radix Dialog `Content`).
 *
 * @param props.side - Edge the sheet comes from (`data-side`, for styling)
 * @param props.dismissOnOutside - Close when the visitor presses or moves focus outside the sheet
 * (Radix's default). Default `true`. `false`: a non-modal sheet that stays open beside the page
 * (a docked panel): pointer-down and focus outside keep it open, the consumer's
 * `onPointerDownOutside` / `onFocusOutside` / `onInteractOutside` still run first; Escape and the
 * sheet's own close controls still close it (Radix listens for Escape on the whole document, so
 * it works with focus on the page: WCAG 2.4.11, persistent content the user opened is dismissible
 * without moving focus).
 */
const SheetContentPrimitive = ({
  className,
  children,
  side,
  ref,
  dismissOnOutside = true,
  onPointerDownOutside,
  onFocusOutside,
  onInteractOutside,
  ...props
}: ComponentProps<typeof SheetPrimitive.Content> & {
  side?: 'top' | 'bottom' | 'left' | 'right';
  ref?: Ref<HTMLDivElement>;
  dismissOnOutside?: boolean;
}) => (
  <SheetPrimitive.Content
    ref={ref}
    className={cn(className)}
    data-side={side}
    onPointerDownOutside={
      dismissOnOutside
        ? onPointerDownOutside
        : (event) => {
            onPointerDownOutside?.(event);
            keepOpen(event);
          }
    }
    onFocusOutside={
      dismissOnOutside
        ? onFocusOutside
        : (event) => {
            onFocusOutside?.(event);
            keepOpen(event);
          }
    }
    onInteractOutside={
      dismissOnOutside
        ? onInteractOutside
        : (event) => {
            onInteractOutside?.(event);
            keepOpen(event);
          }
    }
    {...props}
  >
    {/* Content waiting on a chunk (a lazy namespace's translations, a lazy component)
        waits inside the sheet: the page behind it stays */}
    <Suspense fallback={null}>{children}</Suspense>
  </SheetPrimitive.Content>
);

const SheetHeaderPrimitive = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(className)} {...props} />
);

const SheetFooterPrimitive = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(className)} {...props} />
);

const SheetTitlePrimitive = ({
  className,
  ...props
}: ComponentProps<typeof SheetPrimitive.Title>) => (
  <SheetPrimitive.Title className={cn(className)} {...props} />
);

const SheetDescriptionPrimitive = ({
  className,
  ...props
}: ComponentProps<typeof SheetPrimitive.Description>) => (
  <SheetPrimitive.Description className={cn(className)} {...props} />
);

export { SheetPrimitiveRoot as SheetPrimitive };
export {
  SheetPortalPrimitive,
  SheetOverlayPrimitive,
  SheetTriggerPrimitive,
  SheetClosePrimitive,
  SheetContentPrimitive,
  SheetHeaderPrimitive,
  SheetFooterPrimitive,
  SheetTitlePrimitive,
  SheetDescriptionPrimitive,
};
