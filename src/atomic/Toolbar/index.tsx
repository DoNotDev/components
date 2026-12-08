'use client';
// packages/components/src/atomic/Toolbar/index.tsx

/**
 * @fileoverview Toolbar component
 * @description A group of controls that is one Tab stop: Tab enters it on the control last
 * focused (else the first enabled one), the arrow keys move between its controls, Home and End
 * jump to the first and last, and the next Tab leaves it. Built on Radix UI Toolbar (WAI-ARIA
 * APG toolbar pattern, the same family as `Tabs` and `RadioGroup`). Disabled controls are
 * skipped; the arrows wrap (`loop`).
 *
 * **Toolbar or ButtonGroup?** `ButtonGroup` is the look (joined borders, no keyboard
 * behaviour); `Toolbar` is the keyboard (one Tab stop, arrows inside, no look). They combine:
 * a `ButtonGroup` inside a `Toolbar`. Per the WAI-ARIA APG, use a toolbar only for three or
 * more controls (fewer: plain Tab stops are shorter to reach). A control that needs the same
 * arrow keys itself (a text field, a stepper) belongs only as the last item, or outside.
 *
 * @version 0.1.0
 * @since 0.3.14
 * @author AMBROISE PARK Consulting
 */

import type { ComponentProps } from 'react';

import {
  ToolbarButtonPrimitive,
  ToolbarRootPrimitive,
} from './ToolbarPrimitive';

type ToolbarRootProps = ComponentProps<typeof ToolbarRootPrimitive>;

/** A toolbar is named: by `aria-label` or by the id of its visible title (`aria-labelledby`). */
type ToolbarName =
  | { 'aria-label': string; 'aria-labelledby'?: string }
  | { 'aria-labelledby': string; 'aria-label'?: string };

/**
 * Props for Toolbar. The direction (layout and arrow keys) follows the page: the framework's
 * provider stack hands the language's direction to every Radix root, so no `dir` is passed.
 */
export type ToolbarProps = Omit<
  ToolbarRootProps,
  'aria-label' | 'aria-labelledby'
> &
  ToolbarName & {
    /** The arrow keys that move: Left / Right (`horizontal`) or Up / Down (`vertical`). Default `horizontal`. */
    orientation?: 'horizontal' | 'vertical';
    /** Whether the arrows wrap from the last control to the first and back. Default `true`. */
    loop?: boolean;
  };

/**
 * Toolbar: one Tab stop for a group of controls, arrows inside. Put `ToolbarButton asChild`
 * around each control (a `Button`).
 *
 * @component
 * @example
 * ```tsx
 * <Toolbar aria-label={t('actions')} orientation="vertical">
 *   {replies.map((reply) => (
 *     <ToolbarButton asChild key={reply.id}>
 *       <Button variant="ghost" disabled={reply.disabled}>{reply.label}</Button>
 *     </ToolbarButton>
 *   ))}
 * </Toolbar>
 * ```
 * @param {ToolbarProps} props - The props for the toolbar
 * @returns {JSX.Element} The rendered toolbar
 */
const Toolbar = (props: ToolbarProps) => <ToolbarRootPrimitive {...props} />;

/**
 * One control of a Toolbar, a roving Tab stop. Use `asChild` so the framework `Button` is the
 * item; a `disabled` item is skipped by the arrows.
 */
const ToolbarButton = ToolbarButtonPrimitive;

export default Toolbar;
export { ToolbarButton };
