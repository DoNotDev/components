'use client';
// packages/components/src/atomic/Toolbar/ToolbarPrimitive.tsx

/**
 * @fileoverview Toolbar Primitive
 * @description Low-level Radix UI toolbar wrappers, internal use only. Primitives only apply
 * theme classes - no variants, no CVA.
 *
 * @version 0.1.0
 * @since 0.3.14
 * @author AMBROISE PARK Consulting
 */

import * as ToolbarPrimitive from '@radix-ui/react-toolbar';
import type { ComponentProps } from 'react';

import { cn } from '../../utils/helpers';

/** Toolbar root primitive: `role="toolbar"`, the roving tab stop group. */
const ToolbarRootPrimitive = ({
  className,
  ...props
}: ComponentProps<typeof ToolbarPrimitive.Root>) => (
  <ToolbarPrimitive.Root className={cn('dndev-toolbar', className)} {...props} />
);

/** Toolbar item primitive: one control of the roving group (`asChild` to make a `Button` the item). */
const ToolbarButtonPrimitive = ToolbarPrimitive.Button;

export { ToolbarRootPrimitive, ToolbarButtonPrimitive };
