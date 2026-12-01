'use client';
// packages/components/src/atomic/Toaster/index.tsx

/**
 * @fileoverview Toaster component
 * @description Renders the toast store as a stack: the newest toast in front,
 * up to `VISIBLE_TOASTS` behind it, expanded while the region is hovered or
 * holds focus. Timing lives in the store (`useToast`); Radix runs with an
 * infinite duration and only reports hover / focus / blur via `onPause` /
 * `onResume`. Error and warning toasts are announced assertively, the others
 * politely; text changed by an update is announced through our own live region.
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { AlertTriangle, CheckCircle, Info, XCircle } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { AnimationEvent, ComponentProps, ReactNode } from 'react';

import {
  ToastProvider,
  ToastViewport,
  ToastPrimitive as Toast,
  ToastTitle as ToastTitlePrimitive,
  ToastDescription as ToastDescriptionPrimitive,
  ToastClose as ToastClosePrimitive,
  ToastAction as ToastActionPrimitive,
} from './ToastPrimitive';
import type { ToastType } from './Toast.types';
import {
  useToast,
  removeToast,
  registerToaster,
  VISIBLE_TOASTS,
  type ToasterToast,
} from '../../hooks/useToast';
import Spinner from '../Spinner';
import Stack from '../Stack';
import { useComponentTranslate } from '../../utils/translator';

/**
 * Toast title component with pattern classes
 */
const ToastTitle = (props: ComponentProps<typeof ToastTitlePrimitive>) => (
  <ToastTitlePrimitive {...props} />
);

/**
 * Toast description component with pattern classes
 */
const ToastDescription = (
  props: ComponentProps<typeof ToastDescriptionPrimitive>
) => <ToastDescriptionPrimitive {...props} />;

/**
 * Toast close button component with pattern classes
 */
const ToastClose = (props: ComponentProps<typeof ToastClosePrimitive>) => (
  <ToastClosePrimitive {...props} />
);

/**
 * Toast action button component with pattern classes
 */
const ToastAction = (props: ComponentProps<typeof ToastActionPrimitive>) => (
  <ToastActionPrimitive className="dndev-interactive" {...props} />
);

const TYPE_ICONS: Partial<Record<ToastType, typeof Info>> = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const ASSERTIVE_TYPES: ReadonlySet<ToastType> = new Set(['error', 'warning']);

function toastIcon(type: ToastType, loading: boolean | undefined): ReactNode {
  if (loading) {
    return (
      <span className="dndev-toast-icon" aria-hidden="true">
        <Spinner />
      </span>
    );
  }
  const Icon = TYPE_ICONS[type];
  return Icon ? (
    <Icon className="dndev-toast-icon dndev-size-md" aria-hidden="true" />
  ) : null;
}

/**
 * Writes the stack geometry as CSS variables (no React state): each toast's
 * natural height and its expanded offset, the front height and the expanded
 * height of the whole stack. Cards behind the front one are `inert` while the
 * stack is collapsed; closing cards always are.
 */
function layoutStack(viewport: HTMLElement) {
  const items = Array.from(
    viewport.querySelectorAll<HTMLElement>(':scope > [data-toast-id]')
  );
  const gap = parseFloat(getComputedStyle(viewport).rowGap) || 0;
  const expanded = viewport.dataset.expanded !== undefined;
  let offset = 0;

  items.forEach((item, index) => {
    const body = item.querySelector<HTMLElement>(':scope > .dndev-toast-body');
    const border = item.offsetHeight - item.clientHeight;
    const height = (body?.offsetHeight ?? 0) + border;
    item.style.setProperty('--toast-index', String(index));
    item.style.setProperty('--toast-height', `${height}px`);
    item.style.setProperty('--toast-offset', `${offset}px`);
    item.toggleAttribute('data-behind', index > 0);
    item.inert =
      item.dataset.state === 'closed' || (!expanded && index > 0);
    if (index === 0) {
      viewport.style.setProperty('--toast-front-height', `${height}px`);
    }
    offset += height + gap;
  });

  viewport.style.setProperty('--toast-count', String(items.length));
  viewport.style.setProperty(
    '--toast-stack-height',
    `${Math.max(0, offset - gap)}px`
  );
}

/**
 * The toast region. Mount once at the app root (done by `UIProviders`);
 * trigger toasts with `toast()` / `toast.success()` / `toast.promise()`.
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
function Toaster() {
  const { toasts, pause, resume } = useToast();
  const translate = useComponentTranslate();
  const viewportRef = useRef<HTMLOListElement>(null);
  const politeRef = useRef<HTMLDivElement>(null);
  const assertiveRef = useRef<HTMLDivElement>(null);
  const seen = useRef(new Map<string, Pick<ToasterToast, 'title' | 'description'>>());

  const visible = new Set(
    toasts
      .filter((t) => t.open)
      .slice(0, VISIBLE_TOASTS)
      .map((t) => t.id)
  );
  // Closed toasts stay rendered until their exit animation ends.
  const rendered = toasts.filter((t) => !t.open || visible.has(t.id));

  useEffect(() => registerToaster(), []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const expand = () => {
      viewport.dataset.expanded = '';
      layoutStack(viewport);
    };
    const collapse = () => {
      delete viewport.dataset.expanded;
      layoutStack(viewport);
    };
    const onPointerLeave = () => {
      if (!viewport.contains(document.activeElement)) collapse();
    };
    const onFocusOut = (event: FocusEvent) => {
      if (
        !viewport.contains(event.relatedTarget as Node | null) &&
        !viewport.matches(':hover')
      ) {
        collapse();
      }
    };
    viewport.addEventListener('pointerenter', expand);
    viewport.addEventListener('pointerleave', onPointerLeave);
    viewport.addEventListener('focusin', expand);
    viewport.addEventListener('focusout', onFocusOut);
    return () => {
      viewport.removeEventListener('pointerenter', expand);
      viewport.removeEventListener('pointerleave', onPointerLeave);
      viewport.removeEventListener('focusin', expand);
      viewport.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    layoutStack(viewport);

    // Announce text changed by an update (Radix announces a toast once, on mount).
    const known = seen.current;
    for (const t of rendered) {
      const previous = known.get(t.id);
      if (!previous && t.open && viewport.dataset.expanded !== undefined) {
        pause(t.id); // arrived while the stack is hovered / focused
      }
      if (
        previous &&
        t.open &&
        (previous.title !== t.title || previous.description !== t.description)
      ) {
        const item = Array.from(
          viewport.querySelectorAll<HTMLElement>(':scope > [data-toast-id]')
        ).find((node) => node.dataset.toastId === t.id);
        const text = item?.querySelector('.dndev-toast-content')?.textContent;
        const region = ASSERTIVE_TYPES.has(t.type)
          ? assertiveRef.current
          : politeRef.current;
        if (text && region) {
          region.textContent = '';
          requestAnimationFrame(() => {
            region.textContent = text;
          });
        }
      }
      known.set(t.id, { title: t.title, description: t.description });
    }
    for (const id of known.keys()) {
      if (!rendered.some((t) => t.id === id)) known.delete(id);
    }

    const observer = new ResizeObserver(() => layoutStack(viewport));
    viewport
      .querySelectorAll(':scope > [data-toast-id] > .dndev-toast-body')
      .forEach((body) => observer.observe(body));
    return () => observer.disconnect();
  });

  return (
    <ToastProvider label={translate('toast.label')} duration={Infinity}>
      {rendered.map(function ({
        id,
        title,
        description,
        action,
        type,
        loading,
        open,
        onOpenChange,
        onPause,
        onResume,
        onAnimationEnd,
        // Store-only fields, never passed to the DOM
        onDismiss: _onDismiss,
        isPaused: _isPaused,
        startTime: _startTime,
        remainingTime: _remainingTime,
        duration: _duration,
        ...props
      }: ToasterToast) {
        const icon = toastIcon(type, loading);
        return (
          <Toast
            key={id}
            {...props}
            data-toast-id={id}
            toastType={type}
            type={ASSERTIVE_TYPES.has(type) ? 'foreground' : 'background'}
            forceMount
            open={open}
            onOpenChange={onOpenChange}
            onPause={() => {
              pause(id);
              onPause?.();
            }}
            onResume={() => {
              resume(id);
              onResume?.();
            }}
            onAnimationEnd={(event: AnimationEvent<HTMLLIElement>) => {
              onAnimationEnd?.(event);
              if (!open && event.target === event.currentTarget) {
                removeToast(id);
              }
            }}
          >
            <div
              className="dndev-toast-body"
              data-icon={icon ? '' : undefined}
            >
              {icon}
              <Stack gap="tight" className="dndev-toast-content">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && (
                  <ToastDescription>{description}</ToastDescription>
                )}
              </Stack>
              {action}
              <ToastClose />
            </div>
          </Toast>
        );
      })}
      <ToastViewport ref={viewportRef} />
      <div ref={politeRef} className="dndev-sr-only" aria-live="polite" />
      <div
        ref={assertiveRef}
        className="dndev-sr-only"
        aria-live="assertive"
      />
    </ToastProvider>
  );
}

export default Toaster;
export { ToastProvider, ToastAction };
export type { ToasterToast };
