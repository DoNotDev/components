'use client';

/**
 * @fileoverview Slider component
 * @description Accessible slider component built on Radix UI primitives with semantic color variants.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import * as SliderRadix from '@radix-ui/react-slider';
import { cva } from 'class-variance-authority';
import { useState } from 'react';
import type { ComponentProps } from 'react';

import { SliderPrimitive } from './SliderPrimitive';
import { CONTROL_VARIANT } from '../../utils/constants';
import type { ControlVariant } from '../../utils/constants';
import { cn, getVariantDataAttrs } from '../../utils/helpers';

import './Slider.css';

/** Props for the Slider component. */
export interface SliderProps extends ComponentProps<typeof SliderRadix.Root> {
  /** Semantic color variant */
  variant?: ControlVariant;
  /** Show current value */
  showValue?: boolean;
  /**
   * Accessible name of the slider. Applied to each thumb (the focusable
   * `role="slider"` element), not to the root. Required unless
   * `aria-labelledby` is set. With several thumbs (range), every thumb gets the
   * same name: prefer a single-thumb slider or label via `aria-labelledby`.
   */
  'aria-label'?: string;
  /** Id of the element labelling the slider. Applied to each thumb. */
  'aria-labelledby'?: string;
  /** Invalid state, e.g. from `fieldMessageAria`. Applied to each thumb. */
  'aria-invalid'?: boolean | 'true' | 'false';
  /** Ids describing the slider (a `FieldMessage` slot). Applied to each thumb. */
  'aria-describedby'?: string;
}

const sliderVariants = cva('dndev-slider', {
  variants: {
    variant: {
      [CONTROL_VARIANT.DEFAULT]: '',
      [CONTROL_VARIANT.MUTED]: '',
      [CONTROL_VARIANT.PRIMARY]: '',
      [CONTROL_VARIANT.SECONDARY]: '',
      [CONTROL_VARIANT.ACCENT]: '',
      [CONTROL_VARIANT.SUCCESS]: '',
      [CONTROL_VARIANT.WARNING]: '',
      [CONTROL_VARIANT.DESTRUCTIVE]: '',
    },
  },
  defaultVariants: {
    variant: CONTROL_VARIANT.DEFAULT,
  },
});

/**
 * Accessible slider control with semantic color variants.
 * Supports smooth animations and full range control.
 *
 * @component
 * @example
 * ```tsx
 * <Slider defaultValue={[50]} max={100} step={1} variant="success" />
 * <Slider value={value} onValueChange={setValue} min={0} max={5} step={1} showValue aria-label="Quantity" />
 * ```
 * @param {SliderProps} props - The props for the slider
 * @returns {JSX.Element} The rendered slider
 */
const Slider = ({
  className,
  variant,
  showValue,
  value,
  defaultValue,
  onValueChange,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: SliderProps) => {
  const variantAttrs = getVariantDataAttrs({ variant });
  const [innerValue, setInnerValue] = useState(defaultValue ?? [props.min ?? 0]);
  const currentValue = value ?? innerValue;
  const values = Array.isArray(currentValue)
    ? currentValue
    : [currentValue];

  return (
    <div className="dndev-slider-container">
      <SliderRadix.Root
        className={cn(sliderVariants({ variant }), className)}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => {
          setInnerValue(next);
          onValueChange?.(next);
        }}
        {...variantAttrs}
        {...props}
      >
        <SliderRadix.Track className={cn('dndev-slider-track')}>
          <SliderRadix.Range className={cn('dndev-slider-range')} />
        </SliderRadix.Track>
        {values.map((val, index) => (
          <SliderRadix.Thumb
            key={index}
            className={cn('dndev-slider-thumb')}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
          >
            {showValue && val !== undefined && (
              <span className="dndev-slider-value">{val}</span>
            )}
          </SliderRadix.Thumb>
        ))}
      </SliderRadix.Root>
    </div>
  );
};

export default Slider;
export { SliderPrimitive, CONTROL_VARIANT as SLIDER_VARIANT };
export type { ControlVariant as SliderVariant };
