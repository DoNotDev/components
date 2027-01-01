'use client';

/**
 * @fileoverview Dialog Component
 * @description Accessible dialog component built on Radix UI primitives
 */

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Suspense } from 'react';
import type { ComponentProps, HTMLAttributes, Ref } from 'react';

import { useOverlayOpen } from '../../hooks/useCloseOnBack';
import { cn } from '../../utils/helpers';

/**
 * Dialog root (Radix `Root`), shared by every dialog and sheet. The phone's Back closes it; with
 * `modal={false}` it covers nothing and leaves Back to the page.
 */
const Dialog = (props: ComponentProps<typeof DialogPrimitive.Root>) => (
  <DialogPrimitive.Root
    {...props}
    {...useOverlayOpen(props, { holdsBack: props.modal !== false })}
  />
);
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = ({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Overlay>) => (
  <DialogPrimitive.Overlay className={cn(className)} {...props} />
);

const DialogContent = ({
  className,
  children,
  ref,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & {
  ref?: Ref<HTMLDivElement>;
}) => (
  <DialogPrimitive.Content ref={ref} className={cn(className)} {...props}>
    <Suspense fallback={null}>{children}</Suspense>
  </DialogPrimitive.Content>
);

const DialogHeader = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div data-dialog-header className={cn(className)} {...props} />
);

const DialogFooter = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(className)} {...props} />
);

const DialogTitle = ({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Title>) => (
  <DialogPrimitive.Title className={cn(className)} {...props} />
);

const DialogDescription = ({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) => (
  <DialogPrimitive.Description className={cn(className)} {...props} />
);

export { Dialog as DialogPrimitive };
export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
