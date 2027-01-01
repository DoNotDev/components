/**
 * @fileoverview Keyboard activation of a clickable element that is not a native button
 * @description One rule for every clickable card: focusable, announced as a button, Enter and
 * Space activate it, and a key pressed inside one of its own controls does not.
 *
 * @version 0.1.0
 * @since 0.3.8
 * @author AMBROISE PARK Consulting
 */

import type { KeyboardEvent, KeyboardEventHandler } from 'react';

/** Attributes that make an element a button for the keyboard and assistive technology. */
export interface PressableAttrs<T extends HTMLElement> {
  role: 'button';
  tabIndex: 0;
  onKeyDown: KeyboardEventHandler<T>;
}

/**
 * Button attributes of a clickable element (its `onClick` stays on the element).
 *
 * @param onPress - Runs on Enter and Space
 * @param onKeyDown - The consumer's own handler, called first; `preventDefault()` skips `onPress`
 * @returns Attributes to spread on the element
 * @version 0.1.0
 * @since 0.3.8
 */
export function pressableAttrs<T extends HTMLElement = HTMLDivElement>(
  onPress: () => void,
  onKeyDown?: KeyboardEventHandler<T>
): PressableAttrs<T> {
  return {
    role: 'button',
    tabIndex: 0,
    onKeyDown: (event: KeyboardEvent<T>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (event.target !== event.currentTarget) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      onPress();
    },
  };
}
