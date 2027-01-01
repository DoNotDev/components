/**
 * @fileoverview Button component
 * @description Accessible, type-safe button component with behavioral variants
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { cva } from 'class-variance-authority';
import type { VariantProps } from 'class-variance-authority';
import { Eye, EyeOff, Pencil, Plus, RefreshCw, Save, Trash, Trash2, Upload, X } from 'lucide-react';
import type { LucideProps } from 'lucide-react';
import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ComponentType, MouseEvent, ReactNode } from 'react';

import { DISPLAY } from '../../styles/componentConstants';
import { THEME_VARIANT } from '../../utils/constants';
import { cn, getVariantDataAttrs } from '../../utils/helpers';
import Icon from '../Icons/Icon';
import Spinner from '../Spinner';
import Tooltip from '../Tooltip';
import IconBadge from './IconBadge';
import './Button.css';

/**
 * Button variant constants - THEME_VARIANT + Button-specific variants
 * Used for button styling via data-variant attribute
 */
export const BUTTON_VARIANT = {
  ...THEME_VARIANT,
  GHOST: 'ghost',
  OUTLINE: 'outline',
  LINK: 'link',
} as const;

const buttonVariants = cva('dndev-interactive dndev-button', {
  variants: {
    variant: {
      [THEME_VARIANT.DEFAULT]: '',
      [THEME_VARIANT.MUTED]: '',
      [THEME_VARIANT.PRIMARY]: '',
      [THEME_VARIANT.SECONDARY]: '',
      [THEME_VARIANT.ACCENT]: '',
      [THEME_VARIANT.SUCCESS]: '',
      [THEME_VARIANT.WARNING]: '',
      [THEME_VARIANT.DESTRUCTIVE]: '',
      [BUTTON_VARIANT.GHOST]: '',
      [BUTTON_VARIANT.OUTLINE]: '',
      [BUTTON_VARIANT.LINK]: '',
    },
  },
  defaultVariants: {
    variant: THEME_VARIANT.DEFAULT,
  },
});

/**
 * Button variant type - derived from buttonVariants to ensure type safety
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];

/**
 * What a button does. Each intent brings its icon (and `delete` the destructive
 * variant), so every form shows the same action the same way.
 */
export const BUTTON_INTENT = {
  SAVE: 'save',
  PUBLISH: 'publish',
  UNPUBLISH: 'unpublish',
  /** Logical delete (`remove`, status `deleted`) */
  REMOVE: 'remove',
  /** Hard delete (`delete`) */
  DELETE: 'delete',
  PREVIEW: 'preview',
  RELOAD: 'reload',
  ADD: 'add',
  EDIT: 'edit',
  CANCEL: 'cancel',
} as const;

/** One of {@link BUTTON_INTENT}. */
export type ButtonIntent = (typeof BUTTON_INTENT)[keyof typeof BUTTON_INTENT];

/** Icon of each intent. */
const INTENT_ICON: Record<ButtonIntent, ComponentType<LucideProps>> = {
  save: Save,
  publish: Upload,
  unpublish: EyeOff,
  remove: Trash,
  delete: Trash2,
  preview: Eye,
  reload: RefreshCw,
  add: Plus,
  edit: Pencil,
  cancel: X,
};

/**
 * Button component props interface
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
/** Props passed to render function for custom element composition */
export interface ButtonRenderProps {
  children: ReactNode;
  className: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  'data-variant'?: string;
  'data-display'?: string;
  'data-full-width'?: string;
  'data-wrap'?: string;
  role?: string;
  tabIndex?: number;
  [key: string]: unknown;
}

/**
 * What `disabled` and `loading` put on the element of `render` (a link has no `disabled`):
 * out of the tab order, announced and styled as disabled, a click does nothing.
 */
const DISABLED_RENDER_PROPS = {
  'aria-disabled': true,
  'data-disabled': '',
  tabIndex: -1,
  onClick: (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
  },
};

/** Props for the Button component. */
export interface ButtonProps
  extends
    ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /**
   * Render function for custom element composition (React 19 compatible, no cloneElement).
   * Use this instead of wrapping Button around a Link. The props carry the Button's `ref`
   * (spread them on the element): a HoverCard / Tooltip trigger or a `flyTarget` keeps
   * working on the rendered link (since 0.3.13).
   *
   * @example
   * ```tsx
   * <Button
   *   icon={Home}
   *   render={({ children, ...props }) => (
   *     <Link path="/" {...props}>{children}</Link>
   *   )}
   * >
   *   Home
   * </Button>
   * ```
   */
  render?: (props: ButtonRenderProps) => ReactNode;
  /**
   * Display - controls button presentation
   * - 'compact': Icon-only, no label
   * - 'full': Full button with icon + label
   * - 'auto': Label shown, hidden where the layout has no room: collapsed sidebar,
   *   landing header below 1440px, equal-width action bar on phones (default)
   * @default 'auto'
   */
  display?: (typeof DISPLAY)[keyof typeof DISPLAY];
  /**
   * What the button does: sets its icon (save, publish, delete…) and, for `delete`, the
   * destructive variant. An explicit `icon` or `variant` wins. With the default
   * `display` (auto), `fullWidth` buttons side by side in a Grid of 2+ cells (an
   * equal-width action bar) show the icon only on phones (< 768px).
   */
  intent?: ButtonIntent;
  /** Icon - Lucide component, string name, or ReactNode */
  icon?: ComponentType<LucideProps> | string | ReactNode;
  /**
   * Whether to place icon at end (after text). RTL-safe.
   * @default false
   */
  iconEnd?: boolean;
  /**
   * Count bubble on the icon's corner (cart items, notifications). Rendered only with an
   * icon; `0`, empty or undefined hides it. Decorative: put the count in `aria-label`.
   * When a numeric value increases after mount (including 0 → 1), the bubble plays a short
   * pop (scale, Web Animations API, compositor-only, no layout shift); never on the first
   * render or hydration, on a decrease or a non-numeric value ("99+"), nor under
   * `prefers-reduced-motion: reduce`. While a `flyTo` flight heads to this button (e.g.
   * `ref={flyTarget('cart')}`), an increase waits for it: the previous value stays shown
   * until the image lands, then the new value shows and pops; a cancelled flight shows it
   * without a pop.
   *
   * `true` is the dot: a small accent dot, no value, that never counts (no pop), for "something
   * new here" (a new brand, a new page). Decorative like the bubble: say it in `aria-label`.
   * With an icon it sits on the icon's corner where the bubble would; without one (a text-only
   * link) on the button's top-end corner. It takes no width (absolutely positioned, logical
   * properties: RTL-safe), so nothing reflows. Server-renderable (no client state).
   *
   * @example
   * ```tsx
   * <Button badge={true} aria-label="Brands (new)">Brands</Button>
   * ```
   */
  badge?: number | string | true;
  /** Tooltip text to show on hover */
  tooltip?: string;
  /** Force tooltip to stay open (e.g., after copy action) */
  tooltipForceOpen?: boolean;
  /**
   * Whether the button takes full width of container.
   * @default false
   */
  fullWidth?: boolean;
  /**
   * The label wraps onto as many lines as it needs instead of being cut with an ellipsis:
   * buttons whose label is content (a chat answer, a long translated choice). The button grows
   * in height, never below the touch target.
   * @default false
   */
  wrap?: boolean;
  /**
   * Whether the button is in a loading state.
   * The spinner replaces the icon and the button is disabled, but keeps its variant
   * colours (spinner in the label colour, no fade, no colour change): only the spinner
   * shows the loading. A disabled Button that is not loading takes the muted look.
   * @default false
   */
  loading?: boolean;
  /**
   * Text to show when loading. Falls back to children.
   */
  loadingText?: string;
  /**
   * Upload/progress percentage (0-100).
   * When provided during loading, shows progress indicator instead of spinner.
   */
  progress?: number;
  'aria-label'?: string;
  'aria-describedby'?: string;
}

/**
 * Accessible, type-safe button component with behavioral variants.
 * Supports icons, tooltips, responsive layouts, and render prop composition.
 *
 * React 19: Forwards refs to the native button element for compatibility with form libraries.
 *
 * @component
 * @example
 * ```tsx
 * // Standard button
 * <Button variant="primary" icon={Mail}>Send Email</Button>
 *
 * // Common action: icon (and variant for delete) from the intent
 * <Button intent="save" variant="primary">Save</Button>
 *
 * // With Link (render prop pattern - React 19 compatible)
 * <Button
 *   icon={Home}
 *   render={({ children, ...props }) => (
 *     <Link path="/" {...props}>{children}</Link>
 *   )}
 * >
 *   Home
 * </Button>
 * ```
 *
 * @param {ButtonProps} props - The props for the button
 * @returns {JSX.Element} The rendered button
 */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant: variantProp,
      intent,
      render,
      display = DISPLAY.AUTO,
      icon: iconProp,
      iconEnd = false,
      badge,
      children,
      tooltip,
      tooltipForceOpen,
      fullWidth = false,
      wrap = false,
      loading = false,
      loadingText,
      progress,
      disabled,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      ...props
    },
    ref
  ) => {
    const icon = iconProp ?? (intent ? INTENT_ICON[intent] : undefined);
    const variant =
      variantProp ?? (intent === BUTTON_INTENT.DELETE ? THEME_VARIANT.DESTRUCTIVE : undefined);
    const buttonText = children;
    const hasIcon = !!icon;
    const hasText = !!buttonText;

    const effectiveDisplay = display;

    const isDisabled = disabled || loading;
    const showProgress = loading && progress !== undefined && progress < 100;
    const displayText = loading ? (loadingText ?? buttonText) : buttonText;

    const dot = <span className="dndev-interactive-dot" aria-hidden="true" />;
    const iconWithBadge =
      badge === true ? (
        <span className="dndev-interactive-icon-anchor">
          <Icon icon={icon} />
          {dot}
        </span>
      ) : badge !== undefined ? (
        <IconBadge icon={icon} badge={badge} />
      ) : (
        <Icon icon={icon} />
      );

    const buttonContent = loading ? (
      <>
        {showProgress ? (
          <span className="dndev-button-progress" aria-hidden="true">
            <svg viewBox="0 0 20 20" className="dndev-progress-ring">
              <circle
                cx="10"
                cy="10"
                r="8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                opacity="0.2"
              />
              <circle
                cx="10"
                cy="10"
                r="8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray={`${(progress / 100) * 50.27} 50.27`}
                strokeLinecap="round"
                transform="rotate(-90 10 10)"
              />
            </svg>
          </span>
        ) : (
          <Spinner className="dndev-button-spinner" aria-hidden="true" />
        )}
        {hasText && (
          <span
            className="dndev-interactive-label"
            data-display={effectiveDisplay}
          >
            {displayText}
          </span>
        )}
      </>
    ) : (
      <>
        {icon && !iconEnd && iconWithBadge}
        {hasText && (
          <span
            className="dndev-interactive-label"
            data-display={effectiveDisplay}
          >
            {buttonText}
          </span>
        )}
        {icon && iconEnd && iconWithBadge}
        {badge === true && !icon && dot}
      </>
    );

    const getAriaLabel = (): string | undefined => {
      if (ariaLabel) return ariaLabel;
      if (typeof buttonText === 'string') return buttonText;
      if (typeof buttonText === 'number') return String(buttonText);
      return hasIcon && !hasText ? 'Button' : undefined;
    };

    const variantForDataAttr =
      variant === THEME_VARIANT.DEFAULT ? THEME_VARIANT.PRIMARY : variant;
    const variantAttrs = getVariantDataAttrs({ variant: variantForDataAttr });

    const buttonType = props.type || 'button';
    const { type: _type, ...restProps } = props;

    const elementProps: ButtonRenderProps = {
      children: buttonContent,
      className: cn(
        buttonVariants({ variant, className }),
        'touch-manipulation'
      ),
      'aria-label': getAriaLabel(),
      'aria-describedby': ariaDescribedBy,
      ...variantAttrs,
      ...(fullWidth && { 'data-full-width': 'true' }),
      ...(wrap && { 'data-wrap': 'true' }),
      ...(effectiveDisplay && { 'data-display': effectiveDisplay }),
      ...(loading && { 'data-loading': 'true', 'aria-busy': 'true' }),
      ...restProps,
    };

    const buttonElement = render ? (
      render({
        ...elementProps,
        ...(isDisabled && DISABLED_RENDER_PROPS),
        ref,
      })
    ) : (
      <button
        ref={ref}
        type={buttonType}
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        disabled={isDisabled}
        aria-disabled={isDisabled || undefined}
        {...elementProps}
      >
        {buttonContent}
      </button>
    );

    if (
      effectiveDisplay === DISPLAY.COMPACT ||
      effectiveDisplay === DISPLAY.AUTO
    ) {
      return (
        <Tooltip
          content={tooltip || getAriaLabel() || 'Button'}
          forceOpen={tooltipForceOpen}
        >
          {buttonElement}
        </Tooltip>
      );
    }

    if (tooltip) {
      return (
        <Tooltip content={tooltip} forceOpen={tooltipForceOpen}>
          {buttonElement}
        </Tooltip>
      );
    }

    return buttonElement;
  }
);

Button.displayName = 'Button';

export default Button;
export { buttonVariants };
