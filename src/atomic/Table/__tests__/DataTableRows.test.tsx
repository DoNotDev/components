import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';

import { render } from '../../../utils/__tests__/locale';
import { DataTable } from '../index';
import type { TableColumn } from '../index';

type Row = { id: string; name: string };

const ROWS: Row[] = Array.from({ length: 15 }, (_, i) => ({
  id: `r${i}`,
  name: `Row ${i}`,
}));
const COLUMNS: TableColumn<Row>[] = [
  { key: 'name', title: 'Name', dataIndex: 'name' },
];

const checkboxes = () => screen.getAllByRole('checkbox');

describe('DataTable row selection', () => {
  it('header select-all selects every row across client-side pages', () => {
    const onSelect = vi.fn();
    render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        selectable
        getRowId={(r) => r.id}
        onSelect={onSelect}
        searchable={false}
        pageSize={5}
        onPageSizeChange={() => {}}
      />
    );
    fireEvent.click(checkboxes()[0]);
    expect(onSelect).toHaveBeenLastCalledWith(ROWS);
    expect(checkboxes()[0].getAttribute('data-state')).toBe('checked');
    fireEvent.click(checkboxes()[0]);
    expect(onSelect).toHaveBeenLastCalledWith([]);
  });

  it('drops selected rows that leave the data (deleted)', () => {
    const { rerender } = render(
      <DataTable
        data={ROWS.slice(0, 3)}
        columns={COLUMNS}
        selectable
        getRowId={(r) => r.id}
        searchable={false}
        pagination={false}
      />
    );
    fireEvent.click(checkboxes()[0]);
    rerender(
      <DataTable
        data={ROWS.slice(1, 3)}
        columns={COLUMNS}
        selectable
        getRowId={(r) => r.id}
        searchable={false}
        pagination={false}
      />
    );
    expect(checkboxes()[0].getAttribute('data-state')).toBe('checked');
  });
});

describe('DataTable open cell', () => {
  it('renders a real link to each row', () => {
    render(
      <DataTable
        data={ROWS.slice(0, 2)}
        columns={COLUMNS}
        getRowHref={(r) => `/items/${r.id}`}
        openLabel="Open"
        searchable={false}
        pagination={false}
      />
    );
    const links = screen.getAllByRole('link', { name: 'Open' });
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/items/r0',
      '/items/r1',
    ]);
  });

  it('opens a row of a table that does not edit by the row itself, no open cell', () => {
    const onRowOpen = vi.fn();
    const onRowClick = vi.fn();
    render(
      <DataTable
        data={ROWS.slice(0, 2)}
        columns={COLUMNS}
        onRowOpen={onRowOpen}
        onRowClick={onRowClick}
        searchable={false}
        pagination={false}
      />
    );
    expect(screen.queryByRole('button', { name: 'Open' })).toBeNull();
    fireEvent.click(screen.getByText('Row 0'));
    expect(onRowOpen).toHaveBeenLastCalledWith(ROWS[0]);
    const row = screen.getByText('Row 1').closest('tr')!;
    expect(row.getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(row, { key: 'Enter' });
    expect(onRowOpen).toHaveBeenLastCalledWith(ROWS[1]);
    fireEvent.keyDown(row, { key: ' ' });
    expect(onRowOpen).toHaveBeenCalledTimes(3);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it('renders a button when an editable table opens rows in place', () => {
    const onRowOpen = vi.fn();
    render(
      <DataTable
        data={ROWS.slice(0, 1)}
        columns={COLUMNS}
        editable
        getRowId={(r) => r.id}
        pendingChanges={{}}
        onPendingChange={() => {}}
        onRowOpen={onRowOpen}
        getRowHref={(r) => `/items/${r.id}`}
        openLabel="Open"
        searchable={false}
        pagination={false}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(onRowOpen).toHaveBeenCalledWith(ROWS[0]);
    expect(screen.queryByRole('link', { name: 'Open' })).toBeNull();
  });

  it('requires openLabel', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() =>
      render(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          getRowHref={(r) => `/items/${r.id}`}
        />
      )
    ).toThrow(/openLabel/);
  });
});

describe('DataTable selection without getRowId', () => {
  it('follows the row objects', () => {
    const onSelect = vi.fn();
    const table = (data: Row[]) => (
      <DataTable
        data={data}
        columns={COLUMNS}
        selectable
        onSelect={onSelect}
        searchable={false}
        pagination={false}
      />
    );
    const { rerender } = render(table(ROWS.slice(0, 3)));
    fireEvent.click(checkboxes()[1]);
    fireEvent.click(checkboxes()[2]);
    expect(onSelect).toHaveBeenLastCalledWith([ROWS[0], ROWS[1]]);
    fireEvent.click(checkboxes()[1]);
    expect(onSelect).toHaveBeenLastCalledWith([ROWS[1]]);
    rerender(table([ROWS[0], ROWS[2]]));
    expect(checkboxes().map((box) => box.getAttribute('data-state'))).toEqual([
      'unchecked',
      'unchecked',
      'unchecked',
    ]);
  });
});

describe('DataTable values, pages and export', () => {
  type Stock = { name: string | null; count: number };
  const stockColumns: TableColumn<Stock>[] = [
    { key: 'name', title: 'Name, full', dataIndex: 'name' },
    { key: 'count', title: 'Count', dataIndex: 'count' },
  ];

  afterEach(() => vi.restoreAllMocks());

  it('shows a zero', () => {
    render(
      <DataTable
        data={[{ name: 'Lamp', count: 0 }]}
        columns={stockColumns}
        searchable={false}
        pagination={false}
      />
    );
    expect(screen.getByRole('cell', { name: '0' })).toBeDefined();
  });

  it('shows the last page left when the rows of the open page go away', () => {
    const table = (data: Row[]) => (
      <DataTable
        data={data}
        columns={COLUMNS}
        searchable={false}
        pageSize={5}
        onPageSizeChange={() => {}}
      />
    );
    const { rerender } = render(table(ROWS));
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(screen.getByText('Row 14')).toBeDefined();
    rerender(table(ROWS.slice(0, 10)));
    expect(screen.getByText('Row 9')).toBeDefined();
  });

  it('quotes titles and values that hold a separator, a quote or a line break', async () => {
    let exported: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      exported = blob as Blob;
      return 'blob:csv';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    render(
      <DataTable
        data={[
          { name: 'a\rb', count: 0 },
          { name: 'say "hi"', count: 1 },
          { name: null, count: 2 },
        ]}
        columns={stockColumns}
        searchable={false}
        pagination={false}
        exportable
        exportLabel="Export"
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    expect(await exported?.text()).toBe(
      '"Name, full",Count\n"a\rb",0\n"say ""hi""",1\n,2'
    );
  });
});
