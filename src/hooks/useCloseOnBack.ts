'use client';

/**
 * @fileoverview The phone's Back closes the open overlay
 * @description Asks the browser for its close request (`CloseWatcher`) while an overlay is open:
 * nothing is written in the history, so routers are not disturbed, and the browser keeps the
 * order (the newest overlay first). A browser without `CloseWatcher` keeps its own Back.
 *
 * Escape is a close request too, but only when no handler prevented it: Radix prevents the one it
 * answers, and so does an overlay that refuses it, so one Escape never closes two things.
 *
 * @version 0.1.0
 * @since 0.5.3
 * @author AMBROISE PARK Consulting
 */

import { useEffect, useEffectEvent, useState } from 'react';

/** The part of the browser's `CloseWatcher` used here (absent from TypeScript 5.9's DOM types). */
interface CloseWatcherLike {
  addEventListener: (type: 'close', listener: () => void) => void;
  destroy: () => void;
}

declare global {
  interface Window {
    CloseWatcher?: new () => CloseWatcherLike;
  }
}

/**
 * Holds Back while an overlay is open, and closes the overlay on it.
 *
 * An overlay open before the visitor touched the page does not hold Back: who wants to leave at
 * once can. An overlay that stays open after `onBack` lets the next Back leave the page.
 *
 * @param isHeld - The overlay is open and Back should close it
 * @param onBack - Closes the overlay
 * @version 0.1.0
 * @since 0.5.3
 */
export function useCloseOnBack(isHeld: boolean, onBack: () => void): void {
  const close = useEffectEvent(onBack);
  useEffect(() => {
    if (
      !isHeld ||
      !window.CloseWatcher ||
      !navigator.userActivation.hasBeenActive
    )
      return;
    const watcher = new window.CloseWatcher();
    watcher.addEventListener('close', () => close());
    return () => watcher.destroy();
  }, [isHeld]);
}

/** Open state props of a Radix root. */
export interface OverlayOpenProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** Options of {@link useOverlayOpen}. */
export interface OverlayOpenOptions {
  /**
   * Back closes the overlay while it is open. `false` for a panel that covers nothing.
   * @default true
   */
  holdsBack?: boolean;
  /** Runs before the overlay closes on Back */
  onBack?: () => void;
}

/**
 * Open state of a Radix root that Back closes, driven by `open` or by the overlay itself.
 *
 * @param props - The root's open state props
 * @param options - Whether Back is held, and what it runs first
 * @returns `open` and `onOpenChange` to spread on the Radix root, after its props
 * @version 0.1.0
 * @since 0.5.3
 */
export function useOverlayOpen(
  { open, defaultOpen = false, onOpenChange }: OverlayOpenProps,
  { holdsBack = true, onBack }: OverlayOpenOptions = {}
): { open: boolean; onOpenChange: (open: boolean) => void } {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = open ?? ownOpen;
  const handleOpenChange = (next: boolean) => {
    setOwnOpen(next);
    onOpenChange?.(next);
  };
  useCloseOnBack(isOpen && holdsBack, () => {
    onBack?.();
    handleOpenChange(false);
  });
  return { open: isOpen, onOpenChange: handleOpenChange };
}
