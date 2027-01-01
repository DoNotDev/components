'use client';

/**
 * @fileoverview Segmented date field
 * @description The one field behind DatePicker and DateTimePicker: segmented keyboard
 * input, calendar popover, and the native input on touch screens.
 *
 * @version 0.1.0
 * @since 0.5.3
 * @author AMBROISE PARK Consulting
 */

import { CalendarDays } from 'lucide-react';
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import type {
  ChangeEvent,
  ClipboardEvent,
  KeyboardEvent,
  MouseEvent,
} from 'react';

import type { DatePickerProps } from './index';
import {
  DATE_SEGMENT_BASE,
  clampDay,
  formatWallTime,
  getDaysInMonth,
  getLocaleInfo,
  getSegmentLabels,
  parseAnyDate,
  parseISODate,
  toDate,
  toISODate,
  toISODateTime,
} from '../../utils/date';
import type {
  DateSegmentValues,
  SegmentLabel,
  SegmentLabelType,
} from '../../utils/date';
import { cn } from '../../utils/helpers';
import { componentLabel, useComponentLocale } from '../../utils/translator';
import LazyCalendar, {
  preloadCalendar,
  useIdlePreloadCalendar,
} from '../Calendar/LazyCalendar';
import Icon from '../Icons/Icon';
import { FloatingLabel } from '../Label';
import {
  PopoverPrimitive,
  PopoverTrigger,
  PopoverContent,
} from '../Popover/PopoverPrimitive';

import './DatePicker.css';

interface SegmentConfig extends SegmentLabel {
  type: SegmentLabelType;
  min: number;
  max: number;
  digits: number;
}

interface SegmentValues extends DateSegmentValues {
  hour: number | null;
  minute: number | null;
}

/** Digits typed in a segment that is not full yet. */
interface TypedDigits {
  type: SegmentLabelType;
  text: string;
}

interface SegmentedDateFieldProps extends DatePickerProps {
  /** Adds the hour and minute segments; values are then `YYYY-MM-DDTHH:MM`. */
  withTime?: boolean;
}

const SEGMENT_BASE = {
  ...DATE_SEGMENT_BASE,
  hour: { type: 'hour', min: 0, digits: 2 },
  minute: { type: 'minute', min: 0, digits: 2 },
} as const;

const EMPTY_SEGMENTS: SegmentValues = {
  day: null,
  month: null,
  year: null,
  hour: null,
  minute: null,
};

const TIME_SEGMENTS = ['hour', 'minute'] as const;

function parseSegments(iso: string | null | undefined): SegmentValues {
  if (!iso) return EMPTY_SEGMENTS;
  const [hour, minute] = (iso.split('T')[1] ?? '').split(':').map(Number);
  return { ...parseISODate(iso), hour: hour ?? 0, minute: minute ?? 0 };
}

function segmentsOf(date: Date): SegmentValues {
  return {
    day: date.getDate(),
    month: date.getMonth() + 1,
    year: date.getFullYear(),
    hour: date.getHours(),
    minute: date.getMinutes(),
  };
}

/**
 * Segmented date (and time) input with a calendar popover, and the native input on
 * touch screens. Internal: apps use `DatePicker` or `DateTimePicker`.
 *
 * @component
 */
function SegmentedDateField({
  withTime = false,
  value,
  onChange,
  label,
  info,
  min,
  max,
  required = false,
  disabled = false,
  locale,
  className,
  id: idProp,
  name,
  calendarErrorLabel,
  openCalendarLabel,
  ref,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'data-variant': dataVariant,
}: SegmentedDateFieldProps) {
  useIdlePreloadCalendar();
  const generatedId = useId();
  const id = idProp ?? generatedId;

  const { language, translate } = useComponentLocale();
  const resolvedLocale = locale ?? language;
  const { order, separator } = getLocaleInfo(resolvedLocale);
  const segmentLabels = getSegmentLabels(resolvedLocale);
  const segmentTypes: SegmentLabelType[] = withTime
    ? [...order, ...TIME_SEGMENTS]
    : order;
  const toISO = withTime ? toISODateTime : toISODate;

  const minDate = min ? toDate(min) : undefined;
  const maxDate = max ? toDate(max) : undefined;

  const [segments, setSegments] = useState(() => parseSegments(value));
  const [typing, setTyping] = useState<TypedDigits | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [liveText, setLiveText] = useState('');

  const segmentRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const typingRef = useRef<TypedDigits | null>(null);
  const knownValue = useRef(value || null);

  useEffect(() => {
    if (value === undefined || (value || null) === knownValue.current) return;
    knownValue.current = value || null;
    setSegments(parseSegments(value));
  }, [value]);

  const segmentMax: Record<SegmentLabelType, number> = {
    day: getDaysInMonth(segments.month, segments.year),
    month: 12,
    year: maxDate ? maxDate.getFullYear() : new Date().getFullYear() + 10,
    hour: 23,
    minute: 59,
  };
  const segmentConfigs: SegmentConfig[] = segmentTypes.map((type) => ({
    ...SEGMENT_BASE[type],
    ...segmentLabels[type],
    max: segmentMax[type],
  }));

  /** The date the segments spell, `undefined` while one is empty. */
  function dateOf(segs: SegmentValues): Date | undefined {
    if (segmentTypes.some((type) => segs[type] == null)) return undefined;
    return new Date(
      segs.year!,
      segs.month! - 1,
      segs.day!,
      withTime ? segs.hour! : 0,
      withTime ? segs.minute! : 0
    );
  }

  function emit(next: string | null) {
    knownValue.current = next;
    onChange?.(next);
  }

  function announce(date: Date) {
    const { day, month, year, hour, minute } = segmentsOf(date);
    setLiveText(
      formatWallTime(
        withTime
          ? {
              year: year!,
              month: month!,
              day: day!,
              hour: hour!,
              minute: minute!,
            }
          : { year: year!, month: month!, day: day! },
        resolvedLocale,
        {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
        }
      )
    );
  }

  function clear() {
    setSegments(EMPTY_SEGMENTS);
    emit(null);
    setLiveText('');
  }

  /** Shows new segments; a complete date is kept within `min` / `max` and emitted. */
  function commitSegments(newSegs: SegmentValues) {
    const next =
      newSegs.day == null
        ? newSegs
        : {
            ...newSegs,
            day: clampDay(newSegs.day, newSegs.month, newSegs.year),
          };
    let date = dateOf(next);
    if (!date) {
      setSegments(next);
      if (dateOf(segments)) {
        emit(null);
        setLiveText('');
      }
      return;
    }
    if (minDate && date < minDate) date = minDate;
    if (maxDate && date > maxDate) date = maxDate;
    setSegments(segmentsOf(date));
    emit(toISO(date));
    announce(date);
  }

  function updateTyping(next: TypedDigits | null) {
    typingRef.current = next;
    setTyping(next);
  }

  function commitSegment(type: SegmentLabelType, newValue: number | null) {
    updateTyping(null);
    commitSegments({ ...segments, [type]: newValue });
  }

  function commitTyped(
    { type, min: segMin, max: segMax, digits }: SegmentConfig,
    text: string
  ) {
    let typedValue = Number(text);
    if (type === 'year' && text.length < digits && typedValue <= 99)
      typedValue += 2000;
    commitSegment(type, Math.max(segMin, Math.min(typedValue, segMax)));
  }

  function handleBlur(config: SegmentConfig) {
    if (typingRef.current?.type === config.type)
      commitTyped(config, typingRef.current.text);
  }

  function segmentText({ type, digits, placeholder }: SegmentConfig): string {
    if (typing?.type === type) return typing.text;
    const segment = segments[type];
    return segment == null
      ? placeholder
      : String(segment).padStart(digits, '0');
  }

  function handleContainerClick(e: MouseEvent) {
    if ((e.target as HTMLElement).closest('[role="spinbutton"], button'))
      return;
    const firstEmpty = segmentTypes.findIndex((type) => segments[type] == null);
    segmentRefs.current[Math.max(firstEmpty, 0)]?.focus();
  }

  function handleKeyDown(
    e: KeyboardEvent<HTMLSpanElement>,
    config: SegmentConfig,
    index: number
  ) {
    const { type, min: segMin, max: segMax, digits } = config;
    const currentValue = segments[type];

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        commitSegment(
          type,
          currentValue == null || currentValue >= segMax
            ? segMin
            : currentValue + 1
        );
        break;

      case 'ArrowDown':
        e.preventDefault();
        commitSegment(
          type,
          currentValue == null || currentValue <= segMin
            ? segMax
            : currentValue - 1
        );
        break;

      case 'ArrowRight':
        e.preventDefault();
        segmentRefs.current[index + 1]?.focus();
        break;

      case 'ArrowLeft':
        e.preventDefault();
        segmentRefs.current[index - 1]?.focus();
        break;

      case 'Home':
        e.preventDefault();
        commitSegment(type, segMin);
        break;

      case 'End':
        e.preventDefault();
        commitSegment(type, segMax);
        break;

      case 'Backspace':
        e.preventDefault();
        commitSegment(type, null);
        segmentRefs.current[index - 1]?.focus();
        break;

      case 'Delete':
        e.preventDefault();
        commitSegment(type, null);
        break;

      default: {
        if (e.key < '0' || e.key > '9') break;
        e.preventDefault();
        const text = (typingRef.current?.text ?? '') + e.key;
        const canGrow = type === 'year' || Number(text) * 10 <= segMax;
        if (text.length < digits && canGrow) {
          updateTyping({ type, text });
          break;
        }
        commitTyped(config, text);
        segmentRefs.current[index + 1]?.focus();
        break;
      }
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLSpanElement>) {
    e.preventDefault();
    const date = parseAnyDate(e.clipboardData.getData('text/plain'), resolvedLocale);
    if (!date) return;
    updateTyping(null);
    commitSegments(segmentsOf(date));
  }

  function handleCalendarSelect(date: Date | undefined) {
    if (date) {
      commitSegments({
        ...segmentsOf(date),
        hour: segments.hour ?? 0,
        minute: segments.minute ?? 0,
      });
    } else {
      clear();
    }
    setPopoverOpen(false);
  }

  function handleNativeChange(e: ChangeEvent<HTMLInputElement>) {
    const next = e.target.value || null;
    setSegments(parseSegments(next));
    emit(next);
  }

  const disabledDays: Array<{ before: Date } | { after: Date }> = [];
  if (minDate) disabledDays.push({ before: minDate });
  if (maxDate) disabledDays.push({ after: maxDate });

  const hasYearMonthDay =
    segments.day != null && segments.month != null && segments.year != null;
  const dateValue = hasYearMonthDay
    ? new Date(segments.year!, segments.month! - 1, segments.day!)
    : undefined;
  const fullDate = dateOf(segments);
  const isoValue = fullDate ? toISO(fullDate) : '';

  const segmentedInput = (
    <div className="dndev-datepicker-custom">
      <PopoverPrimitive open={popoverOpen} onOpenChange={setPopoverOpen} modal>
        <div
          className={cn(
            'dndev-datepicker-field',
            withTime && 'dndev-datetimepicker-field'
          )}
          role="group"
          aria-label={
            label ||
            translate(withTime ? 'datePicker.dateTime' : 'datePicker.date')
          }
          data-bare={label ? true : undefined}
          data-disabled={disabled || undefined}
          data-variant={dataVariant}
          aria-invalid={ariaInvalid || undefined}
          onClick={handleContainerClick}
        >
          <div className="dndev-datepicker-segments">
            {segmentConfigs.map((config, index) => (
              <Fragment key={config.type}>
                {index > 0 &&
                  (config.type === 'hour' ? (
                    <span
                      className="dndev-datetimepicker-spacer"
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className="dndev-datepicker-separator"
                      aria-hidden="true"
                    >
                      {config.type === 'minute' ? ':' : separator}
                    </span>
                  ))}
                <span
                  role="spinbutton"
                  tabIndex={disabled ? -1 : 0}
                  aria-valuenow={segments[config.type] ?? undefined}
                  aria-valuemin={config.min}
                  aria-valuemax={config.max}
                  aria-label={config.ariaLabel}
                  data-type={config.type}
                  data-placeholder={segments[config.type] == null || undefined}
                  className="dndev-datepicker-segment"
                  onKeyDown={(e) => handleKeyDown(e, config, index)}
                  onBlur={() => handleBlur(config)}
                  onPaste={handlePaste}
                  ref={(el) => {
                    segmentRefs.current[index] = el;
                  }}
                >
                  {segmentText(config)}
                </span>
              </Fragment>
            ))}
          </div>

          <PopoverTrigger asChild>
            <button
              type="button"
              onPointerEnter={preloadCalendar}
              onFocus={preloadCalendar}
              className="dndev-datepicker-calendar-btn dndev-inline-action-btn"
              disabled={disabled}
              aria-label={componentLabel(
                translate,
                openCalendarLabel,
                'datePicker.openCalendar'
              )}
              tabIndex={disabled ? -1 : 0}
            >
              <Icon icon={CalendarDays} className="dndev-size-md" ariaHidden />
            </button>
          </PopoverTrigger>
        </div>

        <PopoverContent
          align="end"
          sideOffset={4}
          className="dndev-floating dndev-z-tooltip dndev-datepicker-popover"
          onCloseAutoFocus={(e: Event) => {
            e.preventDefault();
            segmentRefs.current[0]?.focus();
          }}
        >
          <LazyCalendar
            errorLabel={calendarErrorLabel}
            {...{
              mode: 'single' as const,
              selected: dateValue,
              onSelect: handleCalendarSelect,
              defaultMonth: dateValue ?? minDate,
              ...(disabledDays.length > 0 ? { disabled: disabledDays } : {}),
              ...(minDate
                ? {
                    startMonth: new Date(
                      minDate.getFullYear(),
                      minDate.getMonth()
                    ),
                  }
                : {}),
              ...(maxDate
                ? {
                    endMonth: new Date(
                      maxDate.getFullYear(),
                      maxDate.getMonth()
                    ),
                  }
                : {}),
            }}
          />
        </PopoverContent>
      </PopoverPrimitive>
    </div>
  );

  const nativeInput = (
    <input
      type={withTime ? 'datetime-local' : 'date'}
      className="dndev-datepicker-native dndev-input"
      value={isoValue}
      onChange={handleNativeChange}
      min={minDate ? toISO(minDate) : undefined}
      max={maxDate ? toISO(maxDate) : undefined}
      required={required}
      disabled={disabled}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid || undefined}
    />
  );

  const content = (
    <div
      ref={ref}
      id={id}
      className={cn(
        'dndev-datepicker',
        withTime && 'dndev-datetimepicker',
        className
      )}
      aria-describedby={ariaDescribedBy}
      data-disabled={disabled || undefined}
    >
      {segmentedInput}
      {nativeInput}
      {name && <input type="hidden" name={name} value={isoValue} />}
      <div className="dndev-datepicker-live" role="status" aria-live="polite">
        {liveText}
      </div>
    </div>
  );

  if (label) {
    return (
      <FloatingLabel
        htmlFor={id}
        label={label}
        info={info}
        disabled={disabled}
        required={required}
      >
        {content}
      </FloatingLabel>
    );
  }

  return content;
}

export default SegmentedDateField;
