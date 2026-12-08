// packages/components/src/atomic/Toolbar/__tests__/Toolbar.test.tsx

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import Button from '../../Button';
import Toolbar, { ToolbarButton } from '../index';

afterEach(cleanup);

/** Radix moves the focus in a timeout after the key. */
const press = async (key: string) => {
  await act(async () => {
    fireEvent.keyDown(document.activeElement!, { key });
    await new Promise((r) => setTimeout(r, 0));
  });
};

const bar = (props: { dir?: 'ltr' | 'rtl'; orientation?: 'horizontal' | 'vertical'; loop?: boolean } = {}) =>
  render(
    <>
      <button type="button">before</button>
      <Toolbar aria-label="Actions" {...props}>
        {['a', 'b', 'c', 'd'].map((id) => (
          <ToolbarButton asChild key={id}>
            <Button variant="ghost" disabled={id === 'c'}>
              {id}
            </Button>
          </ToolbarButton>
        ))}
      </Toolbar>
      <button type="button">after</button>
    </>
  );

const item = (name: string) => screen.getByRole('button', { name });
const stops = () =>
  ['a', 'b', 'c', 'd'].map((name) => item(name).tabIndex);

describe('Toolbar', () => {
  it('is a named toolbar, horizontal by default, with the dndev-toolbar class', () => {
    bar();
    const toolbar = screen.getByRole('toolbar', { name: 'Actions' });
    expect(toolbar.getAttribute('aria-orientation')).toBe('horizontal');
    expect(toolbar.classList.contains('dndev-toolbar')).toBe(true);
  });

  it('is one tab stop: the toolbar itself, its items out of the Tab order until one is focused', () => {
    bar();
    expect(screen.getByRole('toolbar').tabIndex).toBe(0);
    expect(stops()).toEqual([-1, -1, -1, -1]);
  });

  it('Tab entering the toolbar lands on the first enabled item, which becomes the only item tab stop', () => {
    bar();
    act(() => screen.getByRole('toolbar').focus());
    expect(document.activeElement).toBe(item('a'));
    expect(stops()).toEqual([0, -1, -1, -1]);
  });

  it('ArrowRight / ArrowLeft move, skip the disabled item and wrap', async () => {
    bar();
    act(() => item('a').focus());
    await press('ArrowRight');
    expect(document.activeElement).toBe(item('b'));
    await press('ArrowRight');
    expect(document.activeElement).toBe(item('d'));
    expect(stops()).toEqual([-1, -1, -1, 0]);
    await press('ArrowRight');
    expect(document.activeElement).toBe(item('a'));
    await press('ArrowLeft');
    expect(document.activeElement).toBe(item('d'));
  });

  it('Home and End jump to the first and last enabled items', async () => {
    bar();
    act(() => item('b').focus());
    await press('End');
    expect(document.activeElement).toBe(item('d'));
    await press('Home');
    expect(document.activeElement).toBe(item('a'));
  });

  it('horizontal ignores Up / Down; vertical follows Up / Down and ignores Left / Right', async () => {
    const view = bar();
    act(() => item('a').focus());
    await press('ArrowDown');
    expect(document.activeElement).toBe(item('a'));
    view.unmount();
    bar({ orientation: 'vertical' });
    act(() => item('a').focus());
    await press('ArrowRight');
    expect(document.activeElement).toBe(item('a'));
    await press('ArrowDown');
    expect(document.activeElement).toBe(item('b'));
    await press('ArrowUp');
    expect(document.activeElement).toBe(item('a'));
  });

  it('loop={false} stops at the ends', async () => {
    bar({ loop: false });
    act(() => item('d').focus());
    await press('ArrowRight');
    expect(document.activeElement).toBe(item('d'));
  });

  it('right-to-left mirrors Left and Right', async () => {
    bar({ dir: 'rtl' });
    expect(screen.getByRole('toolbar').getAttribute('dir')).toBe('rtl');
    act(() => item('a').focus());
    await press('ArrowLeft');
    expect(document.activeElement).toBe(item('b'));
    await press('ArrowRight');
    expect(document.activeElement).toBe(item('a'));
  });

  it('the disabled item keeps its disabled state', () => {
    bar();
    expect((item('c') as HTMLButtonElement).disabled).toBe(true);
  });

  it('re-entering after the focus left lands on the item last focused', async () => {
    bar();
    act(() => item('a').focus());
    await press('ArrowRight');
    act(() => item('b').blur());
    act(() => screen.getByRole('toolbar').focus());
    expect(document.activeElement).toBe(item('b'));
  });
});
