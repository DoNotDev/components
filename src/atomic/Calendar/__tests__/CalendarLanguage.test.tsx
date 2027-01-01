/** @fileoverview The calendar speaks and reads in the UI language. */

import { render } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it } from 'vitest';

import {
  ComponentLocaleProvider,
  DEFAULT_COMPONENT_LOCALE,
} from '../../../utils/translator';
import Calendar from '../index';

function show(language: string, props: ComponentProps<typeof Calendar> = {}) {
  return render(
    <ComponentLocaleProvider value={{ ...DEFAULT_COMPONENT_LOCALE, language }}>
      <Calendar defaultMonth={new Date(2026, 0, 1)} {...props} />
    </ComponentLocaleProvider>
  ).container;
}

const weekdays = (container: HTMLElement) =>
  [...container.querySelectorAll('.dndev-calendar-weekday')].map(
    (cell) => cell.textContent
  );
const arrow = (container: HTMLElement, side: 'previous' | 'next') =>
  container
    .querySelector(`.dndev-calendar-nav-${side} svg`)
    ?.getAttribute('class');

describe('Calendar language', () => {
  it('REGRESSION: names and labels follow the UI language', () => {
    const container = show('fr');
    expect(weekdays(container)[0]).toBe('lun');
    expect(container.textContent).toContain('janvier');
    expect(
      container
        .querySelector('.dndev-calendar-nav-next')
        ?.getAttribute('aria-label')
    ).toBe('calendar.nextMonth');
    expect(container.querySelector('[aria-label*="jeudi 1 janvier 2026"]')).not.toBeNull();
  });

  it('REGRESSION: a right-to-left language mirrors the grid and its arrows', () => {
    const ltr = show('en');
    const rtl = show('ar-MA');
    expect(rtl.querySelector('[dir="rtl"]')).not.toBeNull();
    expect(arrow(rtl, 'previous')).toBe(arrow(ltr, 'next'));
    expect(arrow(rtl, 'next')).toBe(arrow(ltr, 'previous'));
  });

  it('REGRESSION: classNames add to the framework classes', () => {
    const day = show('en', { classNames: { day: 'mine' } }).querySelector('.mine');
    expect(day?.classList.contains('dndev-calendar-day')).toBe(true);
  });

  it('keeps an explicit formatter', () => {
    const container = show('fr', { formatters: { formatWeekdayName: () => 'X' } });
    expect(weekdays(container)[0]).toBe('X');
  });
});
