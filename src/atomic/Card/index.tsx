'use client';
// packages/components/src/atomic/Card/index.tsx

/**
 * @fileoverview Card component
 * @description Premium card component with behavioral variants and elevation
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import type { VariantProps } from 'class-variance-authority';
import type {
  CSSProperties,
  HTMLAttributes,
  KeyboardEvent,
  ReactNode,
  Ref,
} from 'react';

import type { IconType } from '../../types';
import { SURFACE_VARIANT } from '../../utils/constants';
import { cn, getVariantDataAttrs } from '../../utils/helpers';
import { useLinkRenderer } from '../../utils/linkComponent';
import { surfaceVariants } from '../../utils/variants';
import Icon from '../Icons/Icon';
import List from '../List';
import Slot from '../Slot';
import Stack from '../Stack';
import Text from '../Text';
import { renderCardCover, toCardCover } from './cover';
import type { CardCover, CardCoverImage } from './cover';

export type { CardCover, CardCoverImage } from './cover';

/**
 * Unified content type for all card components.
 * - `string` → renders as Text
 * - `string[]` → renders as List (consumer controls icons via List directly)
 * - `ReactNode` → passthrough (full control)
 */
export type CardContent = string | string[] | ReactNode;

/**
 * Converts CardContent to ReactNode.
 * Use this when rendering CardContent outside of Card component.
 *
 * @param content - CardContent to convert
 * @returns ReactNode ready for rendering
 *
 * @example
 * ```tsx
 * import { renderCardContent, type CardContent } from '@donotdev/components';
 *
 * const MyComponent = ({ content }: { content: CardContent }) => (
 *   <div>{renderCardContent(content)}</div>
 * );
 * ```
 */
export function renderCardContent(content: CardContent | undefined): ReactNode {
  if (!content) return null;
  if (typeof content === 'string') {
    return (
      <Text as="p" level="small">
        {content}
      </Text>
    );
  }
  if (Array.isArray(content)) {
    if (content.length === 1 && typeof content[0] === 'string') {
      return (
        <Text as="p" level="small">
          {content[0]}
        </Text>
      );
    }
    return (
      <List
        items={content}
        gap="tight"
        style={{ listStyle: 'none', paddingInlineStart: 0 }}
      />
    );
  }
  return content;
}

/**
 * Renders card header with icon, title, and subtitle.
 * Groups icon+title+subtitle with no gap (trusts lineHeight).
 *
 * @param icon - Optional icon to display inline with title
 * @param title - Optional title (string or ReactNode for Trans)
 * @param subtitle - Optional subtitle (string or ReactNode for Trans)
 * @param titleAs - Element of the title (default 'div'; 'h2'-'h6' for a real heading)
 * @returns ReactNode ready for rendering
 *
 * @example
 * ```tsx
 * import { renderCardHeader } from '@donotdev/components';
 *
 * // Plain string
 * const header = renderCardHeader(Zap, 'Lightning Fast', 'Build in minutes');
 *
 * // With Trans for rich text
 * const richHeader = renderCardHeader(Zap, <Trans ns="home" i18nKey="title" />);
 * ```
 */
export function renderCardHeader(
  icon?: IconType,
  title?: string | ReactNode,
  subtitle?: string | ReactNode,
  titleAs: CardTitleAs = 'div'
): ReactNode {
  if (!icon && !title && !subtitle) return null;

  return (
    <div className="dndev-card-header">
      {icon && title ? (
        <Stack direction="row" align="center" gap="tight">
          <Icon icon={icon} ariaHidden />
          <Text as={titleAs} level="h3" className="dndev-card-title">
            {title}
          </Text>
        </Stack>
      ) : title ? (
        <Text as={titleAs} level="h3" className="dndev-card-title">
          {title}
        </Text>
      ) : icon ? (
        <Icon icon={icon} ariaHidden />
      ) : null}
      {subtitle && (
        <Text as="div" level="h4" className="dndev-card-subtitle">
          {subtitle}
        </Text>
      )}
    </div>
  );
}

/**
 * Card variant constants - re-exported from shared SURFACE_VARIANT
 * Matches .dndev-surface CSS class
 */
export const CARD_VARIANT = SURFACE_VARIANT;

/**
 * Card variants - uses surfaceVariants + adds .dndev-card grid layout
 */
export type CardVariant = VariantProps<typeof surfaceVariants>['variant'];

/** Props for the Card component. */
/** Element a {@link CardProps.title} renders as. */
export type CardTitleAs = 'div' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

export interface CardProps
  extends
    Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'content'>,
    VariantProps<typeof surfaceVariants> {
  /**
   * Whether to render as a child element (Radix Slot).
   * @default false
   */
  asChild?: boolean;
  /** Optional icon to display inline with title */
  icon?: IconType;
  /** Main title (string or ReactNode for Trans rich text) */
  title?: string | ReactNode;
  /** Subtitle displayed below the title (string or ReactNode for Trans) */
  subtitle?: string | ReactNode;
  /**
   * Element the title renders as. Use `'h2'`-`'h6'` so the title is a real
   * heading in the page outline (visual size stays `h3`); don't wrap the title
   * in your own heading. With `href`, the heading wraps the link.
   * @default 'div'
   */
  titleAs?: CardTitleAs;
  /**
   * Main content - string, string[], or ReactNode.
   * - string → renders as Text
   * - string[] → renders as List
   * - ReactNode → passthrough
   */
  content?: CardContent;
  /** Footer content */
  footer?: ReactNode;
  /** Tooltip text */
  tooltip?: string;
  /**
   * Click handler. Ignored when `href` is set (the link navigates).
   * The card gets `role="button"` and `tabIndex={0}`, and Enter / Space activate
   * it (keys pressed in a nested control do not). An `onClick` card should not
   * contain other interactive controls (nested-interactive a11y rule): use
   * `href` for navigation cards.
   */
  onClick?: () => void;
  /**
   * Destination of the card: renders a real `<a href>` (the title; its hit area
   * stretches over the whole card) through the app router's link, so crawlers
   * follow it and clicks navigate client-side. Buttons and inputs inside the card
   * stay clickable. Without a title, give the card an `aria-label`.
   */
  href?: string;
  /**
   * Whether the card is clickable (enables hover styles).
   * Set to true when wrapped in Link or when onClick is provided.
   * @default false (auto-detected from onClick / href)
   */
  clickable?: boolean;
  /**
   * Whether the card has elevation/shadow.
   * @default false
   */
  elevated?: boolean;
  /**
   * Full-bleed cover: an image (URL or CRUD `Picture`) or a node alone, or a
   * {@link CardCover} with its settings (`{ image, alt, aspect, fit, … }`).
   *
   * Flush to the card's rounded corners (no padding gutter): a top region when the card
   * has a body (title/subtitle/icon/content/footer/children), the whole card when it has
   * none.
   */
  cover?: CardCover | CardCoverImage | ReactNode;
  /**
   * Content of the card's top corners, over the cover and the body (a favourite button,
   * badges, actions). The card insets it, stacks it from the top and aligns it to its
   * corner (several elements: a fragment). Controls in it take their own clicks; anything
   * else lets the click through to the card.
   */
  topStart?: ReactNode;
  /** See {@link CardProps.topStart}. */
  topEnd?: ReactNode;
  /**
   * Optional full-card scrim rendered as `position:absolute; inset:0` at the
   * card root level. Participates in the card's CSS transform (hover lift,
   * etc.) because it is a direct child of `.dndev-card`.
   *
   * Use for status overlays (sold, reserved, signed) that must cover the
   * entire card surface. Clipped to the card's border-radius via
   * `overflow: clip`. `pointer-events:none` — card click-through is
   * preserved. Below the corners (`topStart`, `topEnd`).
   */
  fullOverlay?: ReactNode;
  /**
   * Background treatment for the body slot (the padded region holding
   * title/subtitle/icon/content/footer/children, if any).
   *
   * - `'transparent'` (default) — body background is transparent. Use for
   *   editorial cards where body sits directly on the card surface.
   * - `'solid'` — body renders on `var(--card)` background. Use when mixing
   *   cover + body content and the body needs a clear separation surface.
   *
   * No effect when the body slot is empty (collapsed cover-only card).
   * @default 'transparent'
   */
  bodyBackground?: 'transparent' | 'solid';
  /** React 19: ref is a regular prop */
  ref?: Ref<HTMLDivElement>;
}

/**
 * Premium card component with behavioral variants and elevation.
 * Supports header, content, and footer sections with automatic grid layout.
 *
 * @component
 * @example
 * ```tsx
 * // Classic card: icon + title + subtitle + body
 * <Card
 *   title="Notifications"
 *   subtitle="Manage your preferences"
 *   icon={Bell}
 *   elevated
 * >
 *   <p>Content goes here</p>
 * </Card>
 * ```
 *
 * @example
 * ```tsx
 * // Product card: cover on top, a favourite button and badges in its corners.
 * <Card
 *   href="/products/serum"
 *   cover={{ image: product.images[0], alt: product.name, aspect: '1 / 1', fit: 'contain' }}
 *   topStart={<FavouriteButton />}
 *   topEnd={<><Badge>New</Badge><Badge>Vegan</Badge></>}
 *   title="Serum"
 *   footer="€24"
 * />
 * ```
 *
 * @param {CardProps} props - The props for the card
 * @returns {JSX.Element} The rendered card
 */
const Card = ({
  className,
  variant,
  asChild = false,
  icon,
  title,
  subtitle,
  titleAs,
  content,
  footer,
  children,
  tooltip,
  onClick,
  onKeyDown,
  href,
  clickable,
  elevated,
  cover,
  topStart,
  topEnd,
  fullOverlay,
  bodyBackground = 'transparent',
  style,
  ref,
  ...props
}: CardProps) => {
  const Comp = asChild ? Slot : 'div';

  const variantAttrs = getVariantDataAttrs({ variant });
  const isClickable =
    clickable !== undefined ? clickable : !!onClick || !!href;
  const LinkComponent = useLinkRenderer();
  const hasLink = !!href && !asChild;
  const isButtonCard = !!onClick && !hasLink;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !onClick) return;
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      if (event.key === ' ') event.preventDefault();
      onClick();
    }
  };
  const buttonAttrs = isButtonCard
    ? { role: 'button', tabIndex: 0, onKeyDown: handleKeyDown }
    : { onKeyDown };

  const header = renderCardHeader(
    icon,
    hasLink && title ? (
      <LinkComponent href={href} className="dndev-card-link">
        {title}
      </LinkComponent>
    ) : (
      title
    ),
    subtitle,
    titleAs
  );
  const contentNode = renderCardContent(content);
  const hasContent = Boolean(contentNode || children);
  const hasBody = Boolean(header || hasContent || footer);
  const resolvedCover = toCardCover(cover);
  const hasCover = Boolean(resolvedCover.image);
  const coverNode = renderCardCover(resolvedCover, hasBody);

  const cardAttrs = {
    ...variantAttrs,
    'data-role': 'card',
    ...(elevated !== undefined && {
      'data-elevated': elevated ? 'true' : 'false',
    }),
    ...(isClickable && { 'data-clickable': 'true' }),
    ...(hasLink && { 'data-has-link': 'true' }),
    ...(hasCover && { 'data-has-cover': 'true' }),
    ...(hasCover && !hasBody && { 'data-cover-only': 'true' }),
    ...(fullOverlay !== undefined && { 'data-has-full-overlay': 'true' }),
  };

  // When cover-only, the card itself owns the aspectRatio so the cover fills it.
  // No height otherwise: a stretched grid / flex item fills its row (equal-height
  // cards), a parent aligned to the start keeps the card at its content height.
  const rootStyle: CSSProperties = {
    width: '100%',
    ...(hasCover &&
      !hasBody && { aspectRatio: resolvedCover.aspect ?? '4 / 5' }),
    ...style,
  };

  // asChild: Slot requires exactly one child (React.Children.only).
  // Skip internal structure — just merge Card props onto the single child.
  if (asChild) {
    return (
      <Comp
        ref={ref}
        className={cn('dndev-card', surfaceVariants({ variant }), className)}
        style={rootStyle}
        {...cardAttrs}
        onClick={onClick}
        {...buttonAttrs}
        title={tooltip}
        {...props}
      >
        {children}
      </Comp>
    );
  }

  return (
    <Comp
      ref={ref}
      className={cn('dndev-card', surfaceVariants({ variant }), className)}
      style={rootStyle}
      {...cardAttrs}
      onClick={hasLink ? undefined : onClick}
      {...buttonAttrs}
      title={tooltip}
      {...props}
    >
      {hasLink && !title && (
        <LinkComponent
          href={href}
          className="dndev-card-link"
          aria-label={props['aria-label']}
        />
      )}
      {coverNode}
      {fullOverlay && (
        <div className="dndev-card-full-overlay">{fullOverlay}</div>
      )}
      {topStart && (
        <div className="dndev-card-corner" data-corner="top-start">
          {topStart}
        </div>
      )}
      {topEnd && (
        <div className="dndev-card-corner" data-corner="top-end">
          {topEnd}
        </div>
      )}
      {hasBody && (
        <div className="dndev-card-body" data-body-background={bodyBackground}>
          {header}
          {hasContent && (
            <div className="dndev-card-content">
              {contentNode}
              {children}
            </div>
          )}
          {footer && <div className="dndev-card-footer">{footer}</div>}
        </div>
      )}
    </Comp>
  );
};

export default Card;
