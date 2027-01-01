import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ComponentLocaleProvider } from '../../../utils/translator';
import JsonViewer from '../JsonViewer';

const data = { a: { b: { c: { d: 'deep' } } } };
const nodes = () => screen.getAllByRole('button', { expanded: true });

describe('JsonViewer', () => {
  it('REGRESSION: a node open by default closes on a click, and opens again', () => {
    render(<JsonViewer data={data} />);
    fireEvent.click(nodes()[0]!);
    expect(screen.queryByText('a:')).toBeNull();
    fireEvent.click(screen.getByRole('button', { expanded: false }));
    expect(screen.getByText('a:')).toBeTruthy();
  });

  it('REGRESSION: expand all opens every level, collapse all closes the root', () => {
    render(<JsonViewer data={data} showCopyButton={false} />);
    expect(screen.queryByText('"deep"')).toBeNull();
    fireEvent.click(screen.getByText('jsonViewer.expandAll'));
    expect(screen.getByText('"deep"')).toBeTruthy();
    fireEvent.click(screen.getByText('jsonViewer.collapseAll'));
    expect(screen.queryByText('a:')).toBeNull();
  });

  it('REGRESSION: a key holding a dot does not toggle another node', () => {
    render(<JsonViewer data={{ 'a.b': { x: 1 }, a: { b: { y: 2 } } }} defaultDepth={3} />);
    fireEvent.click(screen.getByText('a.b:'));
    expect(screen.queryByText('x:')).toBeNull();
    expect(screen.getByText('y:')).toBeTruthy();
  });

  it('REGRESSION: shows dates, undefined and bigint', () => {
    render(<JsonViewer data={{ d: new Date(0), u: undefined, n: 5n, bad: new Date(NaN) }} />);
    for (const text of ['"1970-01-01T00:00:00.000Z"', 'undefined', '5', 'null'])
      expect(screen.getByText(text)).toBeTruthy();
  });

  it('REGRESSION: counts are translated', () => {
    render(
      <ComponentLocaleProvider
        value={{
          language: 'fr',
          timeZone: 'UTC',
          translate: (key, values) => `${key}|${values?.count ?? ''}`,
        }}
      >
        <JsonViewer data={[1, 2]} collapsed />
      </ComponentLocaleProvider>
    );
    expect(screen.getByText('jsonViewer.items|2')).toBeTruthy();
  });
});
