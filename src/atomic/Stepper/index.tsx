'use client';

/**
 * @fileoverview Stepper component
 * @description Reusable stepper component for step-by-step workflows. Shows one step at a time with navigation.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { cva, type VariantProps } from 'class-variance-authority';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useRef } from 'react';
import type { ComponentType, KeyboardEvent, ReactNode } from 'react';

import type { IconType } from '../../types';
import { THEME_VARIANT } from '../../utils/constants';
import { arrowStep } from '../../utils/arrowStep';
import { cn, getVariantDataAttrs } from '../../utils/helpers';
import { componentLabel, useComponentTranslate } from '../../utils/translator';
import Button, { BUTTON_VARIANT } from '../Button';
import Card from '../Card';
import Stack from '../Stack';
import './Stepper.css';

/** Single step definition within a Stepper. */
export interface StepperStep {
  /** Step number (0-indexed or 1-indexed, displayed as-is) */
  number: number;
  /** Step title */
  title: string;
  /** Step icon (optional) */
  icon?: ReactNode;
  /** Step content */
  content: ReactNode;
}

const stepperVariants = cva('', {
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
    },
  },
  defaultVariants: {
    variant: THEME_VARIANT.DEFAULT,
  },
});

/** Union of available Stepper variant values. */
export type StepperVariant = VariantProps<typeof stepperVariants>['variant'];

/** Props for the Stepper component -- multi-step navigation with content panels. */
export interface StepperProps extends VariantProps<typeof stepperVariants> {
  /** Array of steps to display */
  steps: StepperStep[];
  /** Initial active step index (0-based) */
  defaultStep?: number;
  /** Whether to show step numbers in navigation */
  showStepNumbers?: boolean;
  /** Show previous/next navigation buttons (default: false) */
  showNavigation?: boolean;
  /** Show step info text "Step X of Y" (default: false) */
  showStepInfo?: boolean;
  /** Label for previous button (default: `dndev` `actions.previous`) */
  previousLabel?: string;
  /** Label for next button (default: `dndev` `actions.next`) */
  nextLabel?: string;
  /** Template function for step info (default: `dndev` `stepper.stepOf`) */
  stepInfoTemplate?: (current: number, total: number) => string;
  /** Additional CSS classes */
  className?: string;
  /** Callback when step changes */
  onStepChange?: (stepIndex: number) => void;
  /** Controlled active step (0-based). When set, Stepper is controlled. */
  activeStep?: number;
  /** Show primary Next / secondary Previous buttons below the card (default: false) */
  showPrimaryNavigation?: boolean;
}

/**
 * Reusable stepper component for step-by-step workflows.
 * Shows one step at a time with navigation controls.
 *
 * @component
 * @example
 * ```tsx
 * <Stepper
 *   steps={[
 *     { number: 1, title: 'Step 1', content: <div>Step 1 Content</div> },
 *     { number: 2, title: 'Step 2', content: <div>Step 2 Content</div> }
 *   ]}
 * />
 * ```
 * @param {StepperProps} props - The props for the stepper
 * @returns {JSX.Element | null} The rendered stepper
 */
export const Stepper: ComponentType<StepperProps> = ({
  steps,
  defaultStep = 0,
  showStepNumbers = true,
  showNavigation = false,
  showStepInfo = false,
  previousLabel: previousLabelProp,
  nextLabel: nextLabelProp,
  stepInfoTemplate,
  variant,
  className,
  onStepChange,
  activeStep: controlledStep,
  showPrimaryNavigation = false,
}) => {
  const translate = useComponentTranslate();
  const previousLabel = componentLabel(translate, previousLabelProp, 'actions.previous');
  const nextLabel = componentLabel(translate, nextLabelProp, 'actions.next');
  const [internalStep, setInternalStep] = useState(defaultStep);
  const navRef = useRef<HTMLDivElement>(null);
  const variantAttrs = getVariantDataAttrs({ variant });

  const isControlled = controlledStep !== undefined;
  const activeStep = isControlled ? controlledStep : internalStep;

  const handleStepChange = (newStep: number) => {
    if (newStep >= 0 && newStep < steps.length) {
      if (!isControlled) setInternalStep(newStep);
      onStepChange?.(newStep);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const isOwnKey =
      e.target === e.currentTarget || navRef.current?.contains(e.target as Node);
    const direction = isOwnKey ? arrowStep(e) : 0;
    if (direction === 0) return;
    e.preventDefault();
    handleStepChange(activeStep + direction);
  };

  const currentStep = steps[activeStep];
  const isFirstStep = activeStep === 0;
  const isLastStep = activeStep === steps.length - 1;

  if (!currentStep) {
    return null;
  }

  return (
    <Stack
      className={cn('dndev-stepper-container', className)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label={translate('stepper.label')}
    >
      <div ref={navRef} className="dndev-stepper-nav">
        {showNavigation && (
          <button
            type="button"
            onClick={() => handleStepChange(activeStep - 1)}
            disabled={isFirstStep}
            className="dndev-interactive"
            data-role="stepper-nav-arrow"
            aria-label={previousLabel}
            {...variantAttrs}
          >
            <ChevronLeft />
          </button>
        )}

        {steps.map((step, index) => (
          <div key={index} className="dndev-stepper-nav-item">
            <button
              type="button"
              onClick={() => handleStepChange(index)}
              className="dndev-interactive"
              data-role="stepper-button"
              data-state={
                index === activeStep
                  ? 'active'
                  : index < activeStep
                    ? 'completed'
                    : 'pending'
              }
              aria-current={index === activeStep ? 'step' : undefined}
              aria-label={translate('stepper.goToStep', {
                number: step.number,
                title: step.title,
              })}
              {...variantAttrs}
            >
              {showStepNumbers ? step.number : index + 1}
            </button>
            {index < steps.length - 1 && (
              <div
                className="dndev-stepper-connector"
                data-completed={index < activeStep ? 'true' : 'false'}
              />
            )}
          </div>
        ))}

        {showNavigation && (
          <button
            type="button"
            onClick={() => handleStepChange(activeStep + 1)}
            disabled={isLastStep}
            className="dndev-interactive"
            data-role="stepper-nav-arrow"
            aria-label={nextLabel}
            {...variantAttrs}
          >
            <ChevronRight />
          </button>
        )}
      </div>

      <Card
        className="dndev-stepper-card-content"
        icon={
          currentStep.icon &&
          typeof currentStep.icon === 'object' &&
          currentStep.icon !== null &&
          'props' in currentStep.icon &&
          currentStep.icon.props &&
          typeof currentStep.icon.props === 'object' &&
          'icon' in currentStep.icon.props
            ? (currentStep.icon.props as { icon?: IconType }).icon
            : (currentStep.icon as IconType | undefined)
        }
        title={currentStep.title}
        content={currentStep.content}
      />

      {showStepInfo && (
        <div className="dndev-stepper-info">
          {stepInfoTemplate
            ? stepInfoTemplate(activeStep + 1, steps.length)
            : translate('stepper.stepOf', {
                current: activeStep + 1,
                total: steps.length,
              })}
        </div>
      )}

      {showPrimaryNavigation && (
        <div className="dndev-stepper-actions">
          <Button
            variant={BUTTON_VARIANT.SECONDARY}
            onClick={() => handleStepChange(activeStep - 1)}
            disabled={isFirstStep}
            aria-label={previousLabel}
          >
            {previousLabel}
          </Button>
          <Button
            variant={BUTTON_VARIANT.PRIMARY}
            onClick={() => handleStepChange(activeStep + 1)}
            disabled={isLastStep}
            aria-label={nextLabel}
          >
            {nextLabel}
          </Button>
        </div>
      )}
    </Stack>
  );
};

export default Stepper;
export { stepperVariants };
