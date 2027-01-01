import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import TreeView from '../index';

const nodes = [
  { id: 'src', label: 'src', children: [{ id: 'app', label: 'App.tsx' }] },
  { id: 'readme', label: 'README.md' },
];
const items = () =>
  screen.getAllByRole('treeitem').map((item) => item.dataset.id);
const tabStops = () =>
  screen
    .getAllByRole('treeitem')
    .filter((item) => item.tabIndex === 0)
    .map((item) => item.dataset.id);
const press = (key: string) =>
  fireEvent.keyDown(document.activeElement!, { key });

describe('TreeView', () => {
  it('REGRESSION: a focused child stays the current item, its parent does not take over', () => {
    render(
      <TreeView nodes={nodes} aria-label="Files" defaultExpanded={['src']} />
    );
    screen.getAllByRole('treeitem')[0]!.focus();
    press('ArrowDown');
    expect(document.activeElement!.getAttribute('data-id')).toBe('app');
    expect(tabStops()).toEqual(['app']);
    press('ArrowDown');
    expect(document.activeElement!.getAttribute('data-id')).toBe('readme');
    press('ArrowUp');
    press('ArrowLeft');
    expect(document.activeElement!.getAttribute('data-id')).toBe('src');
  });

  it('REGRESSION: one item is always reachable with Tab, also when nodes arrive late or a branch closes', () => {
    const { rerender } = render(<TreeView nodes={[]} aria-label="Files" />);
    rerender(<TreeView nodes={nodes} aria-label="Files" expanded={['src']} />);
    expect(tabStops()).toEqual(['src']);
    screen.getAllByRole('treeitem')[0]!.focus();
    press('ArrowDown');
    rerender(<TreeView nodes={nodes} aria-label="Files" expanded={[]} />);
    expect(tabStops()).toEqual(['src']);
  });

  it('renders a branch only while it is open', () => {
    render(<TreeView nodes={nodes} aria-label="Files" />);
    expect(items()).toEqual(['src', 'readme']);
    screen.getAllByRole('treeitem')[0]!.focus();
    press('*');
    expect(items()).toEqual(['src', 'app', 'readme']);
  });

  it('selects with Enter and finds by typing', () => {
    const onSelect = vi.fn();
    render(<TreeView nodes={nodes} aria-label="Files" onSelect={onSelect} />);
    screen.getAllByRole('treeitem')[0]!.focus();
    press('r');
    press('Enter');
    expect([...onSelect.mock.calls[0]![0]]).toEqual(['readme']);
  });
});
