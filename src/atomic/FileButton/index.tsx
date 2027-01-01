'use client';

/**
 * @fileoverview File Button Component
 * @description Button component that triggers file input selection. Provides a styled button interface for file uploads.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import type { VariantProps } from 'class-variance-authority';
import { useRef, type InputHTMLAttributes, type ReactNode } from 'react';

import { cn } from '../../utils/helpers';
import { pressableAttrs } from '../../utils/pressable';
import { useComponentTranslate } from '../../utils/translator';
import { buttonVariants } from '../Button';
import Slot from '../Slot';
import './FileButton.css';

/** Props for the FileButton component -- styled button that triggers file input selection. */
export interface FileButtonProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'children' | 'size'>,
    VariantProps<typeof buttonVariants> {
  label?: ReactNode;
  asChild?: boolean;
}

/**
 * File button component
 *
 * Renders a button that triggers file input selection.
 *
 * @param {FileButtonProps} props - Component props
 * @returns {JSX.Element} File button component
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
const FileButton = ({
  label: labelProp,
  variant = 'primary',
  className,
  asChild = false,
  onChange,
  ...inputProps
}: FileButtonProps) => {
  const translate = useComponentTranslate();
  const label = labelProp ?? translate('actions.upload');
  const internalRef = useRef<HTMLInputElement | null>(null);

  const handleClick = () => {
    internalRef.current?.click();
  };

  const buttonProps = {
    className: cn(buttonVariants({ variant, className }), 'dndev-file-button-label'),
    'aria-label': typeof label === 'string' ? label : undefined,
    'aria-disabled': inputProps.disabled || undefined,
    onClick: handleClick,
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center' }}>
      {asChild ? (
        <Slot {...buttonProps} {...(inputProps.disabled ? { role: 'button' } : pressableAttrs<HTMLElement>(handleClick))}>
          {label}
        </Slot>
      ) : (
        <button type="button" disabled={inputProps.disabled} {...buttonProps}>
          {label}
        </button>
      )}
      <input
        {...inputProps}
        ref={internalRef}
        type="file"
        className="dndev-sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          onChange?.(event);
        }}
      />
    </div>
  );
};

/**
 * Default export of file button component
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export default FileButton;
