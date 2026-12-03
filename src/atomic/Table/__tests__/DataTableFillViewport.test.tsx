// packages/components/src/atomic/Table/__tests__/DataTableFillViewport.test.tsx

import { describe, it, expect } from 'vitest';

import { render } from '../../../utils/__tests__/locale';
import { fillBlockSize } from '../fillViewport';
import { DataTable } from '../index';

// `fillViewport`: the table's scroll area takes the height the page leaves it (the scroll
// container's visible height minus what is above the table and under it), applied by
// Table.css from 1024px. happy-dom has no layout: element boxes are set by hand.

function box(element: Element, top: number, height: number) {
  element.getBoundingClientRect = () =>
    ({ top, bottom: top + height, height, left: 0, right: 0, width: 0, x: 0, y: top }) as DOMRect;
}

/** main (scrolls, 800px visible, 8px bottom padding) > section (24px) > DataTable root. */
function page(scrollTop: number) {
  const main = document.createElement('main');
  main.style.overflowY = 'auto';
  main.style.paddingBlockEnd = '8px';
  Object.defineProperty(main, 'clientHeight', { value: 800 });
  main.scrollTop = scrollTop;
  const section = document.createElement('section');
  section.style.paddingBlockEnd = '24px';
  const root = document.createElement('div');
  const scope = document.createElement('div');
  const wrapper = document.createElement('div');
  scope.append(wrapper);
  root.append(scope);
  section.append(root);
  main.append(section);
  document.body.append(main);
  // main's top at 64 (app header); the table starts 150px into the page, 500px high,
  // 40px of pagination under it inside the DataTable.
  box(main, 64, 800);
  box(wrapper, 64 + 150 - scrollTop, 500);
  box(root, 64 + 100 - scrollTop, 50 + 500 + 40);
  return { main, wrapper, root };
}

describe('DataTable fillViewport', () => {
  it('leaves the visible height minus what is above and under the table', () => {
    const { main, wrapper, root } = page(0);
    // 800 - 150 above - (40 pagination + 24 section + 8 main padding)
    expect(fillBlockSize(wrapper, root)).toBe(578);
    main.remove();
  });

  it('gives the same height whatever the page scroll', () => {
    const { main, wrapper, root } = page(120);
    expect(fillBlockSize(wrapper, root)).toBe(578);
    main.remove();
  });

  it('marks the scroll area only when set', () => {
    const rows = [{ id: 'a', name: 'Alpha' }];
    const columns = [{ key: 'name', title: 'Name', dataIndex: 'name' as const }];
    const { container, rerender } = render(
      <DataTable data={rows} columns={columns} searchable={false} />
    );
    const wrapper = () => container.querySelector('.dndev-table-wrapper')!;
    expect(wrapper().hasAttribute('data-fill')).toBe(false);
    rerender(<DataTable data={rows} columns={columns} searchable={false} fillViewport />);
    expect(wrapper().hasAttribute('data-fill')).toBe(true);
    expect(wrapper().getAttribute('style')).toContain('--table-fill-block-size');
    rerender(<DataTable data={rows} columns={columns} searchable={false} />);
    expect(wrapper().hasAttribute('data-fill')).toBe(false);
    expect(wrapper().getAttribute('style') ?? '').not.toContain('--table-fill-block-size');
  });
});
