'use client';

/**
 * @fileoverview Stacked Cards Component
 * @description Simple stacked cards with scroll-reveal. Active card shows full content,
 * stacked cards show only bottom edge with number.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import type { ComponentType, CSSProperties } from 'react';

import Button from '../../atomic/Button';
import { renderCardHeader, renderCardContent } from '../../atomic/Card';
import Separator, { SEPARATOR_VARIANT } from '../../atomic/Separator';
import Text from '../../atomic/Text';
import { useIntersectionObserver } from '../../hooks/useIntersectionObserver';
import type { ComponentData } from '../../types';
import { cn, getVariantDataAttrs } from '../../utils/helpers';
import { useLinkRenderer } from '../../utils/linkComponent';
import { pressableAttrs } from '../../utils/pressable';
import { useComponentTranslate } from '../../utils/translator';
import { surfaceVariants } from '../../utils/variants';
import type { SurfaceVariantProps } from '../../utils/variants';

/**
 * Card data for StackedCards
 */
export type StackedCardData = ComponentData & {
  /** Custom number/label (e.g. "01", "Week 1"). Defaults to index. */
  number?: string | number;
};

/** Kept for backwards compatibility */
export type ResponsiveHeight = [number, number];

/**
 * StackedCards props
 */
export type StackedCardsProps = {
  items: StackedCardData[];
  variant?: SurfaceVariantProps['variant'];
  ariaLabel?: string;
  /** Intersection threshold for reveal (0.0 - 1.0) @default 0.3 */
  threshold?: number;
  className?: string;
  style?: CSSProperties;
};

/**
 * StackedCards - Simple scroll-reveal stacked cards
 *
 * Active card renders at full height. Stacked cards show only bottom edge with number.
 * No height calculations - content determines size.
 *
 * @example
 * ```tsx
 * <StackedCards
 *   items={[
 *     { icon: Zap, title: "Fast", content: ["Quick setup", "Easy config"] },
 *     { icon: Shield, title: "Secure", content: ["Encrypted", "Private"] },
 *   ]}
 * />
 * ```
 */
const StackedCardsContent: ComponentType<StackedCardsProps> = ({
  items,
  className,
  ariaLabel,
  variant,
  style,
  threshold = 0.3,
}) => {
  const translate = useComponentTranslate();
  return (
    <div
      className={cn('dndev-stacked-cards-container', className)}
      aria-label={ariaLabel ?? translate('stackedCards.label')}
      style={style}
    >
      {items.map((item, index) => (
        <StackItem
          key={index}
          item={item}
          index={index}
          variant={variant}
          threshold={threshold}
        />
      ))}
    </div>
  );
};

/** Individual stack item */
const StackItem: ComponentType<{
  item: StackedCardData;
  index: number;
  variant?: SurfaceVariantProps['variant'];
  threshold: number;
}> = ({ item, index, variant, threshold }) => {
  const { ref, isIntersecting } = useIntersectionObserver<HTMLElement>({
    threshold,
    rootMargin: '0px 0px -20% 0px',
    once: true,
  });

  const LinkComponent = useLinkRenderer();
  const { href, onClick, cta } = item;
  const isButton = !!onClick && !href && !cta;
  const header = renderCardHeader(
    item.icon,
    href ? (
      <LinkComponent href={href} className="dndev-card-link">
        {item.title}
      </LinkComponent>
    ) : (
      item.title
    ),
    item.subtitle
  );
  const contentNode = renderCardContent(item.content);

  return (
    <section
      ref={ref}
      className="dndev-stack-item"
      data-stacked={isIntersecting ? 'false' : 'true'}
    >
      <div
        className={cn('dndev-card', surfaceVariants({ variant }))}
        {...getVariantDataAttrs({ variant })}
        data-role="card"
        data-clickable={onClick || href ? 'true' : undefined}
        data-has-link={href ? 'true' : undefined}
        onClick={href ? undefined : onClick}
        {...(isButton && onClick && pressableAttrs(onClick))}
      >
        <div className="dndev-stack-content">
          <div className="dndev-stacked-cards-body">
            <div className="dndev-stacked-cards-left">
              {header}
              {item.description && (
                <Text as="p" level="small" variant="muted">
                  {item.description}
                </Text>
              )}
            </div>

            <Separator
              orientation="vertical"
              variant={SEPARATOR_VARIANT.ACCENT}
              className="dndev-stacked-cards-separator"
            />

            {contentNode && (
              <div className="dndev-stacked-cards-right">{contentNode}</div>
            )}
          </div>

          {cta && (
            <div className="dndev-stacked-cards-cta">
              <Button
                {...(href
                  ? {
                      render: ({ children, ...props }) => (
                        <LinkComponent href={href} {...props}>
                          {children}
                        </LinkComponent>
                      ),
                    }
                  : {
                      onClick: (e) => {
                        e.stopPropagation();
                        onClick?.();
                      },
                    })}
                variant={cta.variant || 'primary'}
                icon={cta.icon}
              >
                {cta.text}
              </Button>
            </div>
          )}
        </div>

        <div className="dndev-stack-number">
          {item.number ?? String(index + 1).padStart(2, '0')}
        </div>
      </div>
    </section>
  );
};

export default StackedCardsContent;
