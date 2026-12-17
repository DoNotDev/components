// packages/components/src/atomic/Card/__tests__/CardLayout.test.tsx

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import Card from '../index';

const css = readFileSync(resolve(__dirname, '../Card.css'), 'utf8');

// Regressions (shop review): `height: 100%` made a Card fill its row even under a
// parent aligned to the start (cart recap stretched to the lines column); the footer
// of equal-height cards sat at different heights (body grid, align-content: start).
describe('Card layout', () => {
  it('takes no height of its own: the parent alignment decides', () => {
    const html = renderToStaticMarkup(<Card title="Recap" footer="Pay" />);
    expect(html).not.toMatch(/height:\s*100%/);
    expect(html).toContain('<div class="dndev-card-footer">Pay</div>');
  });

  it('keeps the aspect ratio of a cover-only card', () => {
    const html = renderToStaticMarkup(<Card cover={{ image: '/a.jpg', aspect: '1 / 1' }} />);
    expect(html).toMatch(/aspect-ratio:\s*1 \/ 1/);
  });

  it('lets the body fill the card and pins the footer to its bottom', () => {
    expect(css).toMatch(/\.dndev-card \{[^}]*display: flex;[^}]*flex-direction: column;/);
    expect(css).not.toMatch(/\.dndev-card \{[^}]*align-content: start/);
    expect(css).toMatch(/\.dndev-card-body \{[^}]*flex: 1 1 auto;/);
    expect(css).toMatch(/\.dndev-card-footer \{\s*margin-block-start: auto;\s*\}/);
  });

  // Item 9 (UAT 2026-12-01, chat result cards): the title-less link was an empty flex child of
  // the card and took a gap slot (an empty ~24px band above the cover and body).
  it('keeps a title-less href link out of the flex flow, covering the card', () => {
    const html = renderToStaticMarkup(<Card href="/p" aria-label="Open P" cover="/p.webp" />);
    expect(html).toMatch(/<div class="dndev-card[^"]*"[^>]*><a[^>]*class="dndev-card-link"/);
    expect(css).toMatch(/\.dndev-card > \.dndev-card-link \{\s*position: absolute;\s*inset: 0;\s*\}/);
  });

  it('puts each corner content in its own corner, with or without a cover', () => {
    for (const cover of [undefined, '/a.jpg']) {
      const html = renderToStaticMarkup(
        <Card title="P" cover={cover} topStart={<i>heart</i>} topEnd={<><b>new</b><b>vegan</b></>} />
      );
      expect(html).toContain('<div class="dndev-card-corner" data-corner="top-start"><i>heart</i></div>');
      expect(html).toContain('<div class="dndev-card-corner" data-corner="top-end"><b>new</b><b>vegan</b></div>');
    }
  });

  it('has no cover region without an image, and keeps it for an empty node', () => {
    const none = renderToStaticMarkup(<Card title="P" cover={{ image: null, aspect: '1 / 1' }} />);
    expect(none).not.toContain('dndev-card-cover');
    expect(none).not.toContain('data-has-cover');
    const empty = renderToStaticMarkup(<Card title="P" cover={{ image: <></>, aspect: '1 / 1' }} />);
    expect(empty).toMatch(/class="dndev-card-cover"[^>]*aspect-ratio:1 \/ 1/);
  });

  it('fills the cover region of a ReactNode cover with its background', () => {
    const html = renderToStaticMarkup(
      <Card title="No picture" cover={{ image: <span />, background: 'muted' }} />
    );
    expect(html).toContain('data-background="muted"');
  });
});
