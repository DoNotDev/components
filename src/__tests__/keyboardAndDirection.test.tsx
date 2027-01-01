import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { InfiniteScroll } from '../index';
import FileButton from '../atomic/FileButton';
import Pagination from '../atomic/Pagination';
import PasswordInput from '../atomic/PasswordInput';
import PinInput from '../atomic/PinInput';
import { ProgressPrimitive } from '../atomic/Progress/ProgressPrimitive';
import QuantityStepper from '../atomic/QuantityStepper';
import Rating from '../atomic/Rating';
import Section from '../atomic/Section';
import Skeleton from '../atomic/Skeleton';
import Slider from '../atomic/Slider';
import { Stepper } from '../atomic/Stepper';
import { DataTable } from '../atomic/Table';
import Tabs from '../atomic/Tabs';
import Tag from '../atomic/Tag';
import VideoPlayer from '../atomic/VideoPlayer';
import SupabaseIcon from '../atomic/Icons/Partner/SupabaseIcon';

afterEach(() => {
  document.documentElement.removeAttribute('dir');
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('reachable with the keyboard', () => {
  it('REGRESSION: the show / hide buttons of PasswordInput and PinInput are in the tab order', () => {
    const { container } = render(
      <>
        <PasswordInput value="" onChange={() => {}} />
        <PinInput length={4} value="" onChange={() => {}} masked revealable />
      </>
    );
    const buttons = [...container.querySelectorAll('button')];
    expect(buttons.length).toBeGreaterThan(0);
    expect(buttons.every((button) => button.tabIndex === 0)).toBe(true);
  });

  it('REGRESSION: FileButton is a real button and its input leaves the tab order', () => {
    const { container } = render(<FileButton label="Attach" />);
    const input = container.querySelector('input')!;
    const opened = vi.spyOn(input, 'click').mockImplementation(() => {});
    const button = screen.getByRole('button', { name: 'Attach' });
    expect(button.tagName).toBe('BUTTON');
    expect(input.tabIndex).toBe(-1);
    fireEvent.click(button);
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it('REGRESSION: an `asChild` FileButton opens with Enter', () => {
    const { container } = render(
      <FileButton asChild label={<span>Attach</span>} />
    );
    const opened = vi
      .spyOn(container.querySelector('input')!, 'click')
      .mockImplementation(() => {});
    fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it('REGRESSION: Enter and Space activate a clickable Tag, not a disabled one', () => {
    const onClick = vi.fn();
    const { rerender } = render(<Tag onClick={onClick}>React</Tag>);
    fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
    fireEvent.keyDown(screen.getByRole('button'), { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
    rerender(
      <Tag onClick={onClick} disabled>
        React
      </Tag>
    );
    fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('REGRESSION: a key pressed after a hold released outside the button still counts', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(
      <QuantityStepper
        value={1}
        max={99}
        onChange={onChange}
        aria-label="Quantity"
        decrementLabel="Less"
        incrementLabel="More"
      />
    );
    const plus = screen.getByRole('button', { name: 'More' });
    fireEvent.pointerDown(plus, { button: 0 });
    act(() => {
      vi.advanceTimersByTime(800);
    });
    fireEvent.pointerLeave(plus);
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(plus, { key: 'Enter' });
    fireEvent.click(plus);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('REGRESSION: a held vertical QuantityStepper shows the value it is reaching', () => {
    vi.useFakeTimers();
    const { container } = render(
      <QuantityStepper
        vertical
        value={1}
        max={99}
        onChange={() => {}}
        aria-label="Quantity"
        decrementLabel="Less"
        incrementLabel="More"
      />
    );
    const plus = screen.getByRole('button', { name: 'More' });
    fireEvent.pointerDown(plus, { button: 0 });
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(
      Number(container.querySelector('output')!.textContent)
    ).toBeGreaterThan(2);
    fireEvent.pointerUp(plus);
    expect(container.querySelector('output')!.textContent).toBe('1');
  });
});

describe('Stepper keys', () => {
  const steps = [
    { number: 1, title: 'One', content: <input aria-label="Name" /> },
    { number: 2, title: 'Two', content: 'Second' },
  ];

  it('REGRESSION: an arrow typed in a field of the step stays in the field', () => {
    const onStepChange = vi.fn();
    render(<Stepper steps={steps} onStepChange={onStepChange} />);
    fireEvent.keyDown(screen.getByLabelText('Name'), { key: 'ArrowRight' });
    expect(onStepChange).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('region'), { key: 'ArrowRight' });
    expect(onStepChange).toHaveBeenCalledWith(1);
  });

  it('REGRESSION: in right-to-left, ArrowLeft is next; the buttons never submit a form', () => {
    const onStepChange = vi.fn();
    const { container } = render(
      <div style={{ direction: 'rtl' }}>
        <Stepper steps={steps} onStepChange={onStepChange} showNavigation />
      </div>
    );
    const region = screen.getByRole('region');
    region.style.direction = 'rtl';
    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    expect(onStepChange).toHaveBeenCalledWith(1);
    expect(
      [...container.querySelectorAll('button')].every(
        (button) => button.type === 'button'
      )
    ).toBe(true);
  });
});

describe('Rating', () => {
  it('REGRESSION: in right-to-left, ArrowLeft adds a star', () => {
    const onChange = vi.fn();
    render(
      <Rating value={2} onChange={onChange} style={{ direction: 'rtl' }} />
    );
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(3);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(1);
  });
});

describe('InfiniteScroll', () => {
  type Notify = (entry: { isIntersecting: boolean; target: Element }) => void;
  let notify: Notify;

  function stubObserver() {
    const observed = new Set<Element>();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: unknown[]) => void) {
          notify = (entry) => callback([entry]);
        }
        observe(element: Element) {
          observed.add(element);
        }
        unobserve(element: Element) {
          observed.delete(element);
        }
        disconnect() {
          observed.clear();
        }
      }
    );
    return observed;
  }

  it('REGRESSION: a failed load stops, says so, and loads again on Retry', async () => {
    const observed = stubObserver();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const loadMore = vi.fn().mockRejectedValue(new Error('offline'));
    render(
      <InfiniteScroll
        items={[1]}
        renderItem={(n: number) => n}
        loadMore={loadMore}
        hasMore
        rootMargin="7px"
      />
    );
    const reach = (isIntersecting: boolean) =>
      act(async () => {
        for (const target of [...observed]) notify({ isIntersecting, target });
      });
    await reach(true);
    expect(loadMore).toHaveBeenCalledTimes(1);
    await reach(true);
    expect(loadMore).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button'));
    });
    expect(loadMore).toHaveBeenCalledTimes(2);
    await reach(false);
    await reach(true);
    expect(loadMore).toHaveBeenCalledTimes(3);
  });
});

describe('pager with every row shown', () => {
  it('REGRESSION: Pagination counts from the first row to the total', () => {
    render(
      <Pagination
        currentPage={1}
        totalPages={1}
        pageSize={0}
        total={60}
        onPageChange={() => {}}
        showingLabel="{{from}}-{{to}}/{{total}}"
      />
    );
    expect(screen.queryByText(/-59|^1-0/)).toBeNull();
    expect(
      screen.getByRole('combobox').getAttribute('aria-label')
    ).toBeTruthy();
  });

  it('REGRESSION: the table keeps its pager after "all", so the choice can be undone', () => {
    const data = Array.from({ length: 30 }, (_, id) => ({
      id: String(id),
      name: `Row ${id}`,
    }));
    const columns = [
      { key: 'name', title: 'Name', dataIndex: 'name' as const },
    ];
    render(
      <DataTable
        data={data}
        columns={columns}
        rowKey="id"
        pagination
        pageSize={0}
        onPageSizeChange={() => {}}
      />
    );
    expect(screen.getByRole('combobox')).toBeTruthy();
  });
});

describe('values and texts', () => {
  it('REGRESSION: Progress measures against `max`', () => {
    const { container } = render(<ProgressPrimitive value={5} max={10} />);
    const indicator = container.querySelector<HTMLElement>(
      '[role="progressbar"] > *'
    )!;
    expect(indicator.style.transform).toContain('-50%');
  });

  it('REGRESSION: an uncontrolled Slider shows the value it moves to, and has a thumb without a value', () => {
    const { container, unmount } = render(
      <Slider defaultValue={[50]} showValue aria-label="Volume" />
    );
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });
    expect(container.querySelector('.dndev-slider-value')!.textContent).toBe(
      '51'
    );
    unmount();
    render(<Slider min={3} aria-label="Volume" />);
    expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('3');
  });

  it('REGRESSION: Skeleton keeps its size next to a `style`', () => {
    const { container } = render(
      <Skeleton width={200} height={40} style={{ opacity: 0.5 }} />
    );
    const style =
      container.querySelector<HTMLElement>('.dndev-skeleton')!.style;
    expect([style.width, style.height, style.opacity]).toEqual([
      '200px',
      '40px',
      '0.5',
    ]);
  });

  it('REGRESSION: an uncontrolled collapsible Section reports opening', () => {
    const onOpenChange = vi.fn();
    render(
      <Section title="More" collapsible onOpenChange={onOpenChange}>
        Body
      </Section>
    );
    fireEvent.click(screen.getByRole('button'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe(
      'true'
    );
  });

  it('REGRESSION: Tabs apply `center` and `minColWidth`', () => {
    render(
      <Tabs
        defaultValue="a"
        center
        minColWidth="120px"
        items={[{ value: 'a', label: 'A', content: 'x' }]}
      />
    );
    expect(screen.getByRole('tablist').getAttribute('data-justify')).toBe(
      'center'
    );
    expect(screen.getByRole('tab').getAttribute('style')).toContain('120px');
  });

  it('Tabs stretch by default, and `justify` wins over `center`', () => {
    const items = [{ value: 'a', label: 'A', content: 'x' }];
    const { rerender } = render(<Tabs defaultValue="a" items={items} />);
    expect(screen.getByRole('tablist').getAttribute('data-justify')).toBe(
      'stretch'
    );
    rerender(<Tabs defaultValue="a" center justify="end" items={items} />);
    expect(screen.getByRole('tablist').getAttribute('data-justify')).toBe(
      'end'
    );
  });

  it('REGRESSION: VideoPlayer without a `url` shows nothing', () => {
    const { container } = render(<VideoPlayer />);
    expect(container.innerHTML).toBe('');
  });

  it('REGRESSION: a video started in place takes the focus', () => {
    const { container } = render(
      <VideoPlayer modal={false} url={{ platform: 'youtube', id: 'abc' }} />
    );
    fireEvent.click(screen.getByRole('button'));
    expect(document.activeElement).toBe(container.querySelector('iframe'));
  });

  it('REGRESSION: two Supabase icons never share a gradient id', () => {
    const { container } = render(
      <>
        <SupabaseIcon />
        <SupabaseIcon />
      </>
    );
    const ids = [...container.querySelectorAll('linearGradient')].map(
      (node) => node.id
    );
    expect(new Set(ids).size).toBe(4);
  });
});
