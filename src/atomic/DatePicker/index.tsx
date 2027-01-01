'use client';

/**
 * @fileoverview DatePicker component
 * @description Accessible date picker with segmented input (DD/MM/YYYY),
 * calendar popover, and automatic mobile native fallback.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import type { Ref } from 'react';

import SegmentedDateField from './SegmentedDateField';

/** Props for the DatePicker component. */
export interface DatePickerProps {
  /** ISO 8601 date string (YYYY-MM-DD) or null */
  value?: string | null;
  /** Emits ISO string (YYYY-MM-DD) or null */
  onChange?: (date: string | null) => void;
  /** FloatingLabel text */
  label?: string;
  /** Help text: an (i) after the label shows it on hover, focus or tap. Needs `label`. */
  info?: string;
  /** Minimum selectable date (ISO string or Date) */
  min?: string | Date;
  /** Maximum selectable date (ISO string or Date) */
  max?: string | Date;
  /** Whether the field is required */
  required?: boolean;
  /** Whether the field is disabled */
  disabled?: boolean;
  /**
   * BCP 47 locale: segment order, separator, placeholders ("DD", "JJ") and segment
   * names. Default: the UI language (ComponentLocaleProvider, the i18n language).
   */
  locale?: string;
  /** Additional CSS classes */
  className?: string;
  /** Element id */
  id?: string;
  /** HTML name attribute for form submission */
  name?: string;
  /**
   * Shown in the calendar popover when the calendar cannot be loaded.
   * @default `dndev` key `datePicker.calendarLoadError`
   */
  calendarErrorLabel?: string;
  /**
   * Accessible label of the calendar button.
   * @default `dndev` key `datePicker.openCalendar`
   * @since 0.3.8
   */
  openCalendarLabel?: string;
  /** React 19 native ref */
  ref?: Ref<HTMLDivElement>;
  /** ARIA describedby for error/helper association */
  'aria-describedby'?: string;
  /** ARIA invalid for error state */
  'aria-invalid'?: boolean;
  /** data-variant for styling (e.g., 'destructive') */
  'data-variant'?: string;
}

/**
 * Accessible date picker with segmented keyboard input, calendar popover,
 * and automatic mobile native fallback.
 *
 * - Desktop: segmented DD/MM/YYYY input with up/down increment, auto-advance
 * - Mobile: native `<input type="date">` (OS picker is better on touch)
 * - Keyboard: Arrow keys between segments, Up/Down to change values, paste-aware
 * - ARIA: spinbutton pattern per segment, full screen reader support
 *
 * @component
 * @example
 * ```tsx
 * <DatePicker label="Date de naissance" value={date} onChange={setDate} />
 * <DatePicker label="Début" min="2024-01-01" required />
 * ```
 */
function DatePicker(props: DatePickerProps) {
  return <SegmentedDateField {...props} />;
}

export default DatePicker;
