'use client';

/**
 * @fileoverview Focus return of a modal opened without a trigger
 * @description Radix gives focus back to the dialog's trigger only. A dialog driven by `open`
 * alone has none: closing it left the focus on the page body.
 *
 * @version 0.1.0
 * @since 0.3.8
 * @author AMBROISE PARK Consulting
 */

import { useRef } from 'react';

/** Focus handlers for a Radix dialog content. */
export interface ReturnFocusHandlers {
  /** Remembers the element focused before the dialog takes the focus */
  onOpenAutoFocus?: (event: Event) => void;
  /** Gives the focus back to that element */
  onCloseAutoFocus?: (event: Event) => void;
}

/**
 * Focus handlers that give the focus back to the element that opened the dialog.
 *
 * @param hasTrigger - The dialog has its own trigger: Radix returns the focus, no handlers
 * @param open - Open state of a dialog driven by `open`: the opener is then read as it turns
 * true, before the content can focus one of its own elements (Radix skips `onOpenAutoFocus`
 * in that case)
 * @returns Handlers to spread on the dialog content
 * @version 0.1.0
 * @since 0.3.8
 */
export function useReturnFocus(
  hasTrigger: boolean,
  open?: boolean
): ReturnFocusHandlers {
  const openerRef = useRef<Element | null>(null);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current && typeof document !== 'undefined') {
    openerRef.current = document.activeElement;
  }
  wasOpen.current = !!open;
  if (hasTrigger) return {};
  return {
    onOpenAutoFocus: () => {
      if (open === undefined) openerRef.current = document.activeElement;
    },
    onCloseAutoFocus: (event) => {
      event.preventDefault();
      if (openerRef.current instanceof HTMLElement) openerRef.current.focus();
    },
  };
}
