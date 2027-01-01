import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import DateTimePicker from '../../DateTimePicker';
import DatePicker, { type DatePickerProps } from '../index';

afterEach(cleanup);

type FieldProps = Omit<DatePickerProps, 'value' | 'onChange'>;

function renderField(
  Picker: typeof DatePicker,
  initial: string | null,
  props: FieldProps = {}
) {
  const onChange = vi.fn();
  let setValue: (value: string | null) => void = () => {};
  function Controlled() {
    const [value, set] = useState(initial);
    setValue = set;
    return (
      <Picker
        locale="en-GB"
        value={value}
        onChange={(next) => {
          onChange(next);
          set(next);
        }}
        {...props}
      />
    );
  }
  const { container } = render(<Controlled />);
  return {
    container,
    onChange,
    reset: (next: string | null) => setValue(next),
  };
}

const segment = (name: string) => screen.getByRole('spinbutton', { name });
const shown = () =>
  screen.getAllByRole('spinbutton').map((element) => element.textContent);
function type(name: string, digits: string) {
  segment(name).focus();
  for (const key of digits)
    fireEvent.keyDown(document.activeElement ?? document.body, { key });
}

describe('DatePicker segments', () => {
  it('shows the value again when the same digits are typed over it', () => {
    renderField(DatePicker, '2024-05-10');
    type('Month', '05');
    type('Year', '2024');
    expect(shown()).toEqual(['10', '05', '2024']);
  });

  it('keeps a half-typed number when an arrow leaves the segment', () => {
    const { onChange } = renderField(DatePicker, '2024-05-10');
    type('Month', '1');
    expect(shown()).toEqual(['10', '1', '2024']);
    fireEvent.keyDown(segment('Month'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(segment('Year'));
    expect(shown()).toEqual(['10', '01', '2024']);
    expect(onChange.mock.calls).toEqual([['2024-01-10']]);
  });

  it('empties only the segment that is erased', () => {
    const { onChange } = renderField(DatePicker, '2024-05-10');
    fireEvent.keyDown(segment('Day'), { key: 'Backspace' });
    expect(onChange.mock.calls).toEqual([[null]]);
    expect(shown()).toEqual(['DD', '05', '2024']);
    type('Day', '12');
    expect(onChange).toHaveBeenLastCalledWith('2024-05-12');
  });

  it('follows a value set from outside, null included', async () => {
    const { reset } = renderField(DatePicker, '2024-05-10');
    reset('2025-06-11');
    await vi.waitFor(() => expect(shown()).toEqual(['11', '06', '2025']));
    reset(null);
    await vi.waitFor(() => expect(shown()).toEqual(['DD', 'MM', 'YYYY']));
  });

  it('shows the date it emits when `min` holds the value back', () => {
    const { onChange } = renderField(DatePicker, '2024-05-10', {
      min: '2024-05-10',
    });
    fireEvent.keyDown(segment('Day'), { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith('2024-05-10');
    expect(shown()).toEqual(['10', '05', '2024']);
  });

  it('waits for the four digits of a year, or takes two as 20xx', () => {
    const { onChange } = renderField(DatePicker, '2024-05-10', {
      max: '2036-12-31',
    });
    type('Year', '2040');
    expect(onChange).toHaveBeenLastCalledWith('2036-05-10');
    type('Year', '29');
    fireEvent.blur(segment('Year'));
    expect(onChange).toHaveBeenLastCalledWith('2029-05-10');
  });

  it('keeps the day inside a shorter month', () => {
    const { onChange } = renderField(DatePicker, '2024-01-31');
    type('Month', '2');
    expect(onChange).toHaveBeenLastCalledWith('2024-02-29');
    expect(shown()).toEqual(['29', '02', '2024']);
  });

  it('pastes a date', () => {
    const { onChange } = renderField(DatePicker, null);
    fireEvent.paste(segment('Day'), {
      clipboardData: { getData: () => '10/05/2024' },
    });
    expect(onChange.mock.calls).toEqual([['2024-05-10']]);
  });
});

describe('DateTimePicker segments', () => {
  it('honours `min` and `max` that carry a time', () => {
    const { container, onChange } = renderField(
      DateTimePicker,
      '2024-05-10T10:30',
      { min: '2024-05-10T10:00', max: '2024-12-31T18:00' }
    );
    type('Hour', '09');
    expect(onChange).toHaveBeenLastCalledWith('2024-05-10T10:00');
    expect(shown()).toEqual(['10', '05', '2024', '10', '00']);
    const native = container.querySelector('input[type="datetime-local"]');
    expect(native?.getAttribute('min')).toBe('2024-05-10T10:00');
    expect(native?.getAttribute('max')).toBe('2024-12-31T18:00');
  });

  it('types a whole date and time from one segment to the next', () => {
    const { onChange } = renderField(DateTimePicker, null);
    type('Day', '100520241430');
    expect(onChange.mock.calls).toEqual([['2024-05-10T14:30']]);
  });

  it('has the class that leaves only the native input on touch screens', () => {
    const { container } = renderField(DateTimePicker, null);
    expect(container.querySelector('.dndev-datepicker-custom')).not.toBeNull();
  });
});
