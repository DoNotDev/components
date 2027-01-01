'use client';

/**
 * @fileoverview DateTimePicker component
 * @description Accessible datetime picker with segmented input (DD/MM/YYYY HH:MM),
 * calendar popover, and automatic mobile native fallback.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import type { Ref } from 'react';

import SegmentedDateField from '../DatePicker/SegmentedDateField';

import './DateTimePicker.css';

/** Props for the DateTimePicker component. */
export interface DateTimePickerProps {
  /**
   * Wall time `YYYY-MM-DDTHH:MM` (no zone) or null. A stored instant is shown in the
   * app's zone: `isoToZonedWallTime(iso, timeZone)` (ComponentLocale `timeZone`).
   */
  value?: string | null;
  /**
   * Emits the wall time `YYYY-MM-DDTHH:MM` or null. Store it as the instant of that wall
   * time in the app's zone: `zonedWallTimeToISO(wall, timeZone)` (what the crud date
   * field and the DataTable `datetime` cell editor do).
   */
  onChange?: (datetime: string | null) => void;
  /** FloatingLabel text */
  label?: string;
  /** Help text: an (i) after the label shows it on hover, focus or tap. Needs `label`. */
  info?: string;
  /** Minimum selectable datetime (ISO string or Date) */
  min?: string | Date;
  /** Maximum selectable datetime (ISO string or Date) */
  max?: string | Date;
  /** Whether the field is required */
  required?: boolean;
  /** Whether the field is disabled */
  disabled?: boolean;
  /**
   * BCP 47 locale: segment order, separator, placeholders ("DD", "HH") and segment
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
 * Accessible datetime picker with segmented keyboard input, calendar popover,
 * and automatic mobile native fallback.
 *
 * - Desktop: segmented DD/MM/YYYY HH:MM input with up/down increment, auto-advance
 * - Mobile: native `<input type="datetime-local">` (OS picker is better on touch)
 * - Keyboard: Arrow keys between segments, Up/Down to change values, paste-aware
 * - ARIA: spinbutton pattern per segment, full screen reader support
 *
 * @component
 * @example
 * ```tsx
 * <DateTimePicker label="Début" value={datetime} onChange={setDatetime} />
 * <DateTimePicker label="Événement" min="2024-01-01T00:00" required />
 * ```
 */
function DateTimePicker(props: DateTimePickerProps) {
  return <SegmentedDateField {...props} withTime />;
}

export default DateTimePicker;
