'use client';
// packages/components/src/hooks/useToast.tsx

/**
 * @fileoverview Toast notification store and API
 * @description One global store (on `window`, so every chunk shares it), one
 * timer per toast, owned here. The `Toaster` renders the store; Radix only
 * reports hover / focus / window blur (through `onPause` / `onResume`) and
 * never closes a toast on its own timer.
 *
 * - Callable from anywhere, even outside React: `toast('success', 'Saved')`,
 *   `toast.success('Saved')`, `toast.promise(save(), { loading, success, error })`.
 * - Same `id` twice = the toast is updated in place (upsert) and its timer restarts.
 * - `duration: 0` or `Infinity` = stays until dismissed.
 * - At most {@link VISIBLE_TOASTS} are shown; later ones wait in a queue, their
 *   timer not started, and are shown when a slot frees. Nothing is dropped.
 * - Client-only: during SSR (`window` undefined) calls are ignored.
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';

import type { ToastType } from '../atomic/Toaster/Toast.types';
import type {
  ToastActionElement,
  ToastProps as ToastPrimitiveProps,
} from '../atomic/Toaster/ToastPrimitive';

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Default life of a toast per type, in ms. Applies when no `duration` is given
 * and the toast carries no `action` (see {@link ACTION_TOAST_DURATION}).
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export const TOAST_DURATIONS: Record<ToastType, number> = {
  default: 5000,
  success: 4000,
  error: 7000,
  warning: 6000,
  info: 5000,
};

/**
 * Default life of a toast that carries an `action` and no `duration`, in ms:
 * time to reach the button (WCAG 2.2.1 Timing Adjustable). An explicit
 * `duration` always wins.
 *
 * @version 0.2.0
 * @since 0.2.0
 * @author AMBROISE PARK Consulting
 */
export const ACTION_TOAST_DURATION = 10000;

/**
 * Toasts shown at once. Later ones wait in the queue (timer not started).
 *
 * @version 0.2.0
 * @since 0.2.0
 * @author AMBROISE PARK Consulting
 */
export const VISIBLE_TOASTS = 3;

// ============================================================================
// TYPES
// ============================================================================

/**
 * Toast options configuration
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export interface ToastOptions {
  /** Reusing an id updates that toast in place and restarts its timer. */
  id?: string;
  title?: ReactNode;
  description?: ReactNode;
  /** A `<ToastAction altText="…">`. Without `duration`, the toast lives {@link ACTION_TOAST_DURATION} ms. */
  action?: ToastActionElement;
  toastType?: ToastType;
  /** In ms. `0` or `Infinity` = stays until dismissed. Default: {@link TOAST_DURATIONS} per type. */
  duration?: number;
  /** Shows a spinner; the toast stays until updated or dismissed (unless `duration` is given). */
  loading?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Called once when the toast closes, whatever closed it (timer, user, `dismiss()`). */
  onDismiss?: () => void;
}

/**
 * Object form accepted by `toast({...})`: the options plus the Radix Root props.
 * The `<li>` HTML `title` attribute (a string) is left out: `title` is the
 * toast's heading, any `ReactNode`.
 *
 * @version 0.2.0
 * @since 0.2.0
 * @author AMBROISE PARK Consulting
 */
export type ToastInput = Omit<ToastPrimitiveProps, 'title'> & ToastOptions;

/**
 * Options of the shorthand forms (`toast(type, message, options)`,
 * `toast.success(message, options)`, …): everything but the title and the type.
 *
 * @version 0.2.0
 * @since 0.2.0
 * @author AMBROISE PARK Consulting
 */
export type ToastShortcutOptions = Omit<ToastInput, 'title' | 'toastType'>;

/**
 * Toast instance type
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export type ToasterToast = Omit<ToastPrimitiveProps, 'toastType' | 'type' | 'title'> &
  ToastOptions & {
    id: string;
    open: boolean;
    type: ToastType;
    /** Resolved life in ms (`Infinity` when persistent). */
    duration: number;
    isPaused: boolean;
    startTime: number;
    /** Time left at the last pause, in ms. */
    remainingTime: number;
  };

/**
 * Handle returned by every toast call.
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export type ToastReturn = {
  id: string;
  dismiss: () => void;
  /** Changing `duration`, `type`/`toastType` or `loading` restarts the timer. */
  update: (props: Partial<ToasterToast>) => void;
};

/**
 * Messages of `toast.promise`. `success` / `error` may be functions of the
 * resolved value / the rejection reason.
 *
 * @version 0.2.0
 * @since 0.2.0
 * @author AMBROISE PARK Consulting
 */
export interface ToastPromiseMessages<T> {
  loading: ReactNode;
  success: ReactNode | ((data: T) => ReactNode);
  error: ReactNode | ((error: unknown) => ReactNode);
}

/**
 * Toast function type with multiple overloads and per-type shortcuts
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export type ToastFunction = {
  (type: ToastType, message: string, options?: ToastShortcutOptions): ToastReturn;
  (message: string): ToastReturn;
  (props: ToastInput): ToastReturn;
  success: (message: ReactNode, options?: ToastShortcutOptions) => ToastReturn;
  error: (message: ReactNode, options?: ToastShortcutOptions) => ToastReturn;
  warning: (message: ReactNode, options?: ToastShortcutOptions) => ToastReturn;
  info: (message: ReactNode, options?: ToastShortcutOptions) => ToastReturn;
  /** Spinner toast that stays until updated or dismissed. */
  loading: (message: ReactNode, options?: ToastShortcutOptions) => ToastReturn;
  /**
   * One toast for the life of a promise: `loading` while pending, then
   * `success` or `error` (type, text and timer updated in place). The promise
   * itself is not changed: await it as usual.
   */
  promise: <T>(
    promise: Promise<T> | (() => Promise<T>),
    messages: ToastPromiseMessages<T>,
    options?: ToastShortcutOptions
  ) => ToastReturn;
  /** Dismisses one toast, or every non-persistent toast when `id` is omitted. */
  dismiss: (id?: string) => void;
  /** Same as the handle's `update`, by id. */
  update: (id: string, props: Partial<ToasterToast>) => void;
};

type Action =
  | { type: 'ADD_TOAST'; toast: ToasterToast }
  | { type: 'UPDATE_TOAST'; toast: Partial<ToasterToast> & { id: string } }
  | { type: 'DISMISS_TOAST'; toastId?: string }
  | { type: 'REMOVE_TOAST'; toastId?: string }
  | { type: 'PAUSE_TOAST'; toastId: string; remainingTime: number }
  | { type: 'RESUME_TOAST'; toastId: string };

interface State {
  toasts: ToasterToast[];
}

interface TimerEntry {
  handle?: ReturnType<typeof setTimeout>;
  /** Time left when the current run started. */
  remaining: number;
  /** When the current run started. */
  since: number;
}

interface ToastStore {
  state: State;
  listeners: Set<() => void>;
  timers: Map<string, TimerEntry>;
  /** Mounted `Toaster`s: with none, a dismissed toast has no exit animation to wait for. */
  toasters: number;
}

// ============================================================================
// STORE (one per page, shared by every chunk through `window`)
// ============================================================================

declare global {
  interface Window {
    __DNDEV_TOAST__?: ToastStore;
  }
}

const EMPTY_STATE: State = { toasts: [] };

const getStore = (): ToastStore | null => {
  if (typeof window === 'undefined') return null;
  window.__DNDEV_TOAST__ ??= {
    state: EMPTY_STATE,
    listeners: new Set(),
    timers: new Map(),
    toasters: 0,
  };
  return window.__DNDEV_TOAST__;
};

/** `0`, negative or non-finite durations mean "stays until dismissed". */
const isPersistent = (duration: number): boolean =>
  !(duration > 0) || !Number.isFinite(duration);

const resolveDuration = (toast: {
  duration?: number;
  type: ToastType;
  action?: unknown;
  loading?: boolean;
}): number => {
  if (toast.duration !== undefined) {
    return isPersistent(toast.duration) ? Infinity : toast.duration;
  }
  if (toast.loading) return Infinity;
  return toast.action ? ACTION_TOAST_DURATION : TOAST_DURATIONS[toast.type];
};

/** Open toasts that are on screen; the other open ones are queued. */
const visibleIds = (toasts: ToasterToast[]): Set<string> =>
  new Set(
    toasts
      .filter((t) => t.open)
      .slice(0, VISIBLE_TOASTS)
      .map((t) => t.id)
  );

/**
 * Toast state reducer. Pure: timers live in the dispatch layer.
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case 'ADD_TOAST': {
      const exists = state.toasts.some((t) => t.id === action.toast.id);
      return {
        toasts: exists
          ? state.toasts.map((t) =>
              t.id === action.toast.id ? action.toast : t
            )
          : [action.toast, ...state.toasts],
      };
    }

    case 'UPDATE_TOAST':
      return {
        toasts: state.toasts.map((t) =>
          t.id === action.toast.id ? { ...t, ...action.toast } : t
        ),
      };

    case 'DISMISS_TOAST':
      return {
        toasts: state.toasts.map((t) =>
          (action.toastId === undefined
            ? !isPersistent(t.duration)
            : t.id === action.toastId)
            ? { ...t, open: false }
            : t
        ),
      };

    case 'REMOVE_TOAST':
      return {
        toasts:
          action.toastId === undefined
            ? []
            : state.toasts.filter((t) => t.id !== action.toastId),
      };

    case 'PAUSE_TOAST':
      return {
        toasts: state.toasts.map((t) =>
          t.id === action.toastId
            ? { ...t, isPaused: true, remainingTime: action.remainingTime }
            : t
        ),
      };

    case 'RESUME_TOAST':
      return {
        toasts: state.toasts.map((t) =>
          t.id === action.toastId ? { ...t, isPaused: false } : t
        ),
      };
  }
};

const timeLeft = (entry: TimerEntry): number =>
  entry.handle === undefined
    ? entry.remaining
    : Math.max(0, entry.remaining - (Date.now() - entry.since));

const stopTimer = (entry: TimerEntry) => {
  if (entry.handle === undefined) return;
  clearTimeout(entry.handle);
  entry.remaining = timeLeft(entry);
  entry.handle = undefined;
};

/**
 * Runs the timer of every visible, unpaused, non-persistent toast and stops
 * all others (queued, paused, closing), keeping their time left.
 */
const syncTimers = (store: ToastStore) => {
  const { toasts } = store.state;
  const visible = visibleIds(toasts);
  const running = new Set<string>();

  for (const t of toasts) {
    if (!visible.has(t.id) || t.isPaused || isPersistent(t.duration)) continue;
    running.add(t.id);
    let entry = store.timers.get(t.id);
    if (!entry) {
      entry = { remaining: t.duration, since: 0 };
      store.timers.set(t.id, entry);
    }
    if (entry.handle === undefined) {
      const id = t.id;
      const current = entry;
      current.since = Date.now();
      current.handle = setTimeout(() => {
        current.handle = undefined;
        current.remaining = 0;
        dismissToast(id);
      }, current.remaining);
    }
  }

  for (const [id, entry] of store.timers) {
    if (!toasts.some((t) => t.id === id)) {
      stopTimer(entry);
      store.timers.delete(id);
    } else if (!running.has(id)) {
      stopTimer(entry);
    }
  }
};

function dispatch(action: Action) {
  const store = getStore();
  if (!store) return;
  store.state = reducer(store.state, action);
  syncTimers(store);
  store.listeners.forEach((listener) => listener());
}

/** Forgets the time already run, so the next run starts from the full duration. */
const resetTimer = (store: ToastStore, id: string) => {
  const entry = store.timers.get(id);
  if (!entry) return;
  stopTimer(entry);
  store.timers.delete(id);
};

const findToast = (id: string): ToasterToast | undefined =>
  getStore()?.state.toasts.find((t) => t.id === id);

/**
 * Closes one toast (or every non-persistent one), calls its `onDismiss`, and
 * removes at once the toasts that are not on screen (queued, or no `Toaster`
 * mounted). On-screen toasts are removed by the `Toaster` when their exit
 * animation ends.
 */
function dismissToast(toastId?: string) {
  const store = getStore();
  if (!store) return;
  const before = store.state.toasts;
  const closing = before.filter(
    (t) =>
      t.open &&
      (toastId === undefined ? !isPersistent(t.duration) : t.id === toastId)
  );
  if (closing.length === 0) return;
  const onScreen = store.toasters > 0 ? visibleIds(before) : new Set<string>();

  dispatch({ type: 'DISMISS_TOAST', toastId });
  closing.forEach((t) => t.onDismiss?.());
  closing
    .filter((t) => !onScreen.has(t.id))
    .forEach((t) => dispatch({ type: 'REMOVE_TOAST', toastId: t.id }));
}

/**
 * Removes a toast from the store (all toasts when `toastId` is omitted).
 * Internal: called by the `Toaster` when a toast's exit animation ends.
 *
 * @version 0.2.0
 * @since 0.2.0
 * @author AMBROISE PARK Consulting
 */
export function removeToast(toastId?: string) {
  dispatch({ type: 'REMOVE_TOAST', toastId });
}

/**
 * Registers a mounted `Toaster`; returns the unregister function.
 * Internal: used by the `Toaster`.
 *
 * @version 0.2.0
 * @since 0.2.0
 * @author AMBROISE PARK Consulting
 */
export function registerToaster(): () => void {
  const store = getStore();
  if (!store) return () => {};
  store.toasters += 1;
  return () => {
    store.toasters -= 1;
  };
}

/**
 * Current store snapshot. Internal: read by the `Toaster` and tests.
 *
 * @version 0.2.0
 * @since 0.2.0
 * @author AMBROISE PARK Consulting
 */
export const getToastState = (): State => getStore()?.state ?? EMPTY_STATE;

function pauseToast(toastId: string) {
  const store = getStore();
  const toast = findToast(toastId);
  if (!store || !toast || toast.isPaused) return;
  const entry = store.timers.get(toastId);
  dispatch({
    type: 'PAUSE_TOAST',
    toastId,
    remainingTime: entry ? timeLeft(entry) : toast.remainingTime,
  });
}

function resumeToast(toastId: string) {
  const toast = findToast(toastId);
  if (!toast || !toast.isPaused) return;
  dispatch({ type: 'RESUME_TOAST', toastId });
}

function updateToast(id: string, props: Partial<ToasterToast>) {
  const store = getStore();
  const current = findToast(id);
  if (!store || !current) return;
  const { toastType, id: _id, duration: _duration, ...rest } = props;
  const patch: Partial<ToasterToast> & { id: string } = { ...rest, id };
  if (toastType) patch.type = toastType;

  const restarts =
    props.duration !== undefined ||
    toastType !== undefined ||
    props.type !== undefined ||
    props.loading !== undefined;
  if (restarts) {
    const next = { ...current, ...patch };
    patch.duration = resolveDuration({
      duration: props.duration,
      type: next.type,
      action: next.action,
      loading: next.loading,
    });
    patch.remainingTime = patch.duration;
    resetTimer(store, id);
  }
  dispatch({ type: 'UPDATE_TOAST', toast: patch });
}

// ============================================================================
// TOAST CREATION
// ============================================================================

let count = 0;
const genId = (): string => `dndev-toast-${++count}`;

const normalizeToastProps = (
  input: ToastType | string | ToastInput,
  message?: string,
  options?: ToastShortcutOptions
): ToastInput => {
  // toast('success', 'message', options?)
  if (typeof input === 'string' && typeof message === 'string') {
    return { ...options, title: message, toastType: input as ToastType };
  }
  // toast('message')
  if (typeof input === 'string') {
    return { title: input, toastType: 'default' };
  }
  // toast({ title, toastType, ... })
  return input;
};

const createToast = (props: ToastInput): ToastReturn => {
  const id = props.id || genId();
  const type: ToastType = props.toastType || 'default';
  const duration = resolveDuration({
    duration: props.duration,
    type,
    action: props.action,
    loading: props.loading,
  });

  const { id: _, toastType: __, duration: ___, ...restProps } = props;

  const update = (updateProps: Partial<ToasterToast>) =>
    updateToast(id, updateProps);
  const dismiss = () => dismissToast(id);

  const newToast: ToasterToast = {
    ...restProps,
    id,
    type,
    duration,
    open: true,
    isPaused: false,
    startTime: Date.now(),
    remainingTime: duration,
    onOpenChange: (open: boolean) => {
      props.onOpenChange?.(open);
      if (!open) dismiss();
    },
  };

  const store = getStore();
  if (!store) return { id, dismiss, update };
  resetTimer(store, id);
  dispatch({ type: 'ADD_TOAST', toast: newToast });

  return { id, dismiss, update };
};

const shortcut =
  (toastType: ToastType) =>
  (message: ReactNode, options?: ToastShortcutOptions): ToastReturn =>
    createToast({ ...options, title: message, toastType });

const promiseToast = <T,>(
  promise: Promise<T> | (() => Promise<T>),
  messages: ToastPromiseMessages<T>,
  options?: ToastShortcutOptions
): ToastReturn => {
  const handle = createToast({
    ...options,
    title: messages.loading,
    toastType: 'default',
    loading: true,
    duration: Infinity,
  });
  const pending = typeof promise === 'function' ? promise() : promise;
  pending.then(
    (data) =>
      handle.update({
        title:
          typeof messages.success === 'function'
            ? messages.success(data)
            : messages.success,
        type: 'success',
        loading: false,
        duration: options?.duration,
      }),
    (error: unknown) =>
      handle.update({
        title:
          typeof messages.error === 'function'
            ? messages.error(error)
            : messages.error,
        type: 'error',
        loading: false,
        duration: options?.duration,
      })
  );
  return handle;
};

/**
 * Standalone toast function. Callable from anywhere, even outside React
 * (event handlers, services, error handlers).
 *
 * @example
 * toast('Operation successful');
 * toast('error', 'Something went wrong');
 * toast('success', t('saved'), { description: t('savedDetail') });
 * toast.success(t('saved'));
 * toast.promise(save(), { loading: t('saving'), success: t('saved'), error: (e) => message(e) });
 * const { id } = toast.loading(t('uploading'));
 * toast.update(id, { toastType: 'success', title: t('uploaded') });
 * toast({
 *   title: t('task.done'),
 *   toastType: 'success',
 *   action: <ToastAction altText={t('undo')} onClick={undo}>{t('undo')}</ToastAction>,
 * });
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
const toast = Object.assign(
  (
    input: ToastType | string | ToastInput,
    message?: string,
    options?: ToastShortcutOptions
  ): ToastReturn => createToast(normalizeToastProps(input, message, options)),
  {
    success: shortcut('success'),
    error: shortcut('error'),
    warning: shortcut('warning'),
    info: shortcut('info'),
    loading: (message: ReactNode, options?: ToastShortcutOptions) =>
      createToast({ ...options, title: message, loading: true }),
    promise: promiseToast,
    dismiss: (id?: string) => dismissToast(id),
    update: (id: string, props: Partial<ToasterToast>) =>
      updateToast(id, props),
  }
) as ToastFunction;

// ============================================================================
// REACT HOOK
// ============================================================================

const subscribe = (callback: () => void) => {
  const store = getStore();
  if (!store) return () => {};
  store.listeners.add(callback);
  return () => {
    store.listeners.delete(callback);
  };
};

const getServerSnapshot = (): State => EMPTY_STATE;

/**
 * React hook for the toast state and actions.
 *
 * @returns `toasts` (all, newest first, queued ones included), `toast`,
 * `dismiss(id?)`, `pause(id)`, `resume(id)`.
 *
 * @version 0.2.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export function useToast() {
  const state = useSyncExternalStore(
    subscribe,
    getToastState,
    getServerSnapshot
  );

  return {
    ...state,
    toast,
    dismiss: dismissToast,
    pause: pauseToast,
    resume: resumeToast,
  };
}

export { toast };
