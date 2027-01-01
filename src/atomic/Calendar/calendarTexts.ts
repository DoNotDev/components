/**
 * @fileoverview Texts of the calendar in the UI language
 * @description Month and weekday names from `Intl` (no date-fns locale to ship), labels from
 * the `dndev` keys.
 *
 * @version 0.1.0
 * @since 0.3.8
 * @author AMBROISE PARK Consulting
 */

import type { ComponentLocale } from '../../utils/translator';
import type { CalendarPrimitiveProps } from './CalendarPrimitive';

/** Longest short weekday name a day column holds; longer ones take the one-letter form. */
const WEEKDAY_MAX_LENGTH = 3;

/**
 * The formatters and labels of react-day-picker in the UI language.
 *
 * @param locale - UI language and translate function
 * @param timeZone - The calendar's own `timeZone` prop: its dates are read in that zone
 * @returns The `formatters` and `labels` props
 * @version 0.1.0
 * @since 0.3.8
 */
export function calendarTexts(
  { language, translate }: Pick<ComponentLocale, 'language' | 'translate'>,
  timeZone?: string
): Required<Pick<CalendarPrimitiveProps, 'formatters' | 'labels'>> {
  const format = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(language, {
      calendar: 'gregory',
      timeZone,
      ...options,
    });
    return (date: Date) => formatter.format(date);
  };
  const month = format({ month: 'long' });
  const monthYear = format({ month: 'long', year: 'numeric' });
  const fullDate = format({ dateStyle: 'full' });
  const weekday = format({ weekday: 'long' });
  const weekdayShort = format({ weekday: 'short' });
  const weekdayNarrow = format({ weekday: 'narrow' });
  const dayLabel = (date: Date, today: boolean | undefined) =>
    today
      ? translate('calendar.today', { date: fullDate(date) })
      : fullDate(date);

  return {
    formatters: {
      formatCaption: monthYear,
      formatMonthDropdown: month,
      formatWeekdayName: (date) => {
        const short = weekdayShort(date).replace(/\.$/, '');
        return short.length > WEEKDAY_MAX_LENGTH ? weekdayNarrow(date) : short;
      },
    },
    labels: {
      labelGrid: monthYear,
      labelGridcell: (date, modifiers) => dayLabel(date, modifiers?.today),
      labelDayButton: (date, modifiers) => {
        const label = dayLabel(date, modifiers.today);
        return modifiers.selected
          ? translate('calendar.selected', { date: label })
          : label;
      },
      labelWeekday: weekday,
      labelMonthDropdown: () => translate('calendar.chooseMonth'),
      labelYearDropdown: () => translate('calendar.chooseYear'),
      labelNext: () => translate('calendar.nextMonth'),
      labelPrevious: () => translate('calendar.previousMonth'),
      labelWeekNumber: (number) => translate('calendar.week', { number }),
      labelWeekNumberHeader: () => translate('calendar.weekNumber'),
    },
  };
}
