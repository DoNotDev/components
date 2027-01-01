import { fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import CrawlContent from '../CrawlContent';
import { parseHtml } from '../utils/parseHtml';

const allowedTags = ['u', 'br', 'i', 'em', 'strong', 'b'] as const;
const html = (source: string, preserveLineBreaks = true) =>
  renderToStaticMarkup(
    <>{parseHtml(source, { allowedTags: [...allowedTags], preserveLineBreaks })}</>
  );

describe('parseHtml', () => {
  it('REGRESSION: keeps the text after a plain <br>', () => {
    expect(html('line one<br>line two')).toBe('line one<br/>line two');
  });

  it('REGRESSION: keeps nested tags and their attributes-bearing parents', () => {
    expect(html('<b><i>x</i></b>')).toBe('<strong><em>x</em></strong>');
    expect(html('<B class="a">x <b>y</b> z</B>!')).toBe(
      '<strong>x <strong>y</strong> z</strong>!'
    );
  });

  it('REGRESSION: breaks the line inside a tag', () => {
    expect(html('<u>a\nb</u>')).toBe('<u>a<br/>b</u>');
  });

  it('leaves out a tag that is not allowed, keeps the text of one never closed', () => {
    expect(html('<script>x</script> <b>y')).toBe('x <strong>y</strong>');
    expect(html('a</b> < b')).toBe('a &lt; b');
  });
});

describe('CrawlContent', () => {
  it('REGRESSION: pauses and resumes from a button that is always there', () => {
    const onPause = vi.fn();
    const onResume = vi.fn();
    render(<CrawlContent content="x" onPause={onPause} onResume={onResume} />);
    fireEvent.click(screen.getByRole('button', { name: 'crawl.pause' }));
    expect(onPause).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'crawl.resume' }));
    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it('REGRESSION: shows the elements of a content array', () => {
    render(<CrawlContent content={[<em key="a">one</em>, 'two', ' ']} />);
    expect(screen.getByText('one').tagName).toBe('EM');
    expect(screen.getByText('two').tagName).toBe('P');
  });
});
