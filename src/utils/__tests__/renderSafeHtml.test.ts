// @vitest-environment jsdom
// packages/components/src/utils/__tests__/renderSafeHtml.test.ts

/**
 * @fileoverview renderSafeHtml: attack payloads, benign rich text, both parsers
 * @description Every case runs twice: with the server parser (parse5,
 * `parseHtml.server.ts`) and with the browser parser (`DOMParser` +
 * `hast-util-from-dom`, `parseHtml.browser.ts`). The jsdom environment provides
 * `DOMParser` for the browser path.
 *
 * Limit: jsdom parses with parse5 too, so the parity test here proves that both entries
 * parse in the same mode, take the same part of the document and convert it to the
 * same hast tree, not that a browser's parser builds the same tree as parse5. The
 * round-trip test proves the server's HTML parses back (no-quirks mode, as the page) to
 * the tree it was rendered from. Chromium's parser and React hydration are checked by
 * `packages/components/tests/safe-html/run.ts`.
 *
 * @version 0.2.0
 * @since 0.4.0
 * @author AMBROISE PARK Consulting
 */

import { createElement } from 'react';
import type { ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { parseHtml as parseInBrowser } from '../parseHtml.browser';
import { parseHtml as parseOnServer } from '../parseHtml.server';

type Parser = 'server' | 'browser';

const parser = vi.hoisted(() => ({ current: 'server' as Parser }));

vi.mock('@donotdev/components/parse-html', async () => {
  const server = await import('../parseHtml.server');
  const browser = await import('../parseHtml.browser');
  return {
    parseHtml: (html: string) =>
      (parser.current === 'server' ? server : browser).parseHtml(html),
  };
});

const { renderSafeHtml } = await import('../renderSafeHtml');

/** The 14 attack payloads of the decision record (2026-12-07-html-sanitizer). */
const PAYLOADS: ReadonlyArray<readonly [string, string]> = [
  ['img onerror', '<img src=x onerror=alert(1)>'],
  ['javascript: href', '<a href="javascript:alert(1)">x</a>'],
  ['mixed-case javascript:', '<a href="JaVaScRiPt:alert(1)">x</a>'],
  ['tab-split javascript:', '<a href="java&#x09;script:alert(1)">x</a>'],
  ['svg script', '<svg><script>alert(1)</script></svg>'],
  [
    'mXSS math/style',
    '<math><mi><mglyph><svg><mtext><style><img src=x onerror=alert(1)></style></mtext></svg></mglyph></mi></math>',
  ],
  ['mXSS noscript', '<noscript><p title="</noscript><img src=x onerror=alert(1)>">'],
  ['form phishing', '<form action="https://evil.example"><input name=p></form>'],
  ['iframe', '<iframe src="https://evil.example"></iframe>'],
  ['style url', '<p style="background:url(javascript:alert(1))">x</p>'],
  [
    'data: svg img',
    '<img src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+">',
  ],
  ['xmp (sanitize-html CVE-2026-44990)', '<xmp><img src=x onerror=alert(1)></xmp>'],
  ['details ontoggle', '<details open ontoggle=alert(1)><summary>s</summary></details>'],
  ['id clobbering', '<img id="cookie"><a name="location">x</a>'],
];

const DANGEROUS_TAG =
  /^(script|iframe|form|style|svg|math|xmp|noscript|object|embed|textarea|template)$/;
const URL_ATTRIBUTE = /^(href|src|srcset|action|formaction|xlink:href)$/i;
const SCRIPT_OR_DATA_URL = /^\s*(javascript|vbscript|data):/i;

/**
 * Dangerous elements and attributes in rendered HTML, found on the DOM a browser
 * builds from it (not on the text: an escaped `&lt;img onerror=…&gt;` inside an
 * attribute value is inert text, which a text regex would flag).
 */
function dangers(html: string): string[] {
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  const found: string[] = [];
  for (const element of body.querySelectorAll('*')) {
    if (DANGEROUS_TAG.test(element.localName)) found.push(`<${element.localName}>`);
    for (const name of element.getAttributeNames()) {
      const value = String(element.getAttribute(name)).replace(/[\t\n\r]/g, '');
      if (/^on/i.test(name) || (URL_ATTRIBUTE.test(name) && SCRIPT_OR_DATA_URL.test(value))) {
        found.push(`${element.localName}[${name}]`);
      }
    }
  }
  return found;
}

/** CRUD rich-text allowlist (Tiptap tags), as `@donotdev/crud` passes it. */
const RICH_TEXT = {
  allowedTags: [
    'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'hr', 'ul', 'ol',
    'li', 'a', 'strong', 'b', 'em', 'i', 'u', 's', 'code', 'br', 'span', 'sub', 'sup',
    'mark', 'table', 'caption', 'colgroup', 'col', 'thead', 'tbody', 'tfoot', 'tr', 'th',
    'td', 'img', 'div', 'figure',
    'figcaption', 'details', 'summary',
  ],
  allowedAttributes: [
    'href', 'target', 'rel', 'src', 'alt', 'width', 'height', 'class', 'colspan',
    'rowspan',
  ],
} as const;

const BENIGN =
  '<h2>T</h2><p><strong>b</strong> <a href="https://ok.example" target="_blank" rel="noopener">ok</a></p><ul><li>i</li></ul><table><tbody><tr><td colspan="2">c</td></tr></tbody></table><img src="https://ok.example/a.png" alt="a"><pre><code class="language-ts">x</code></pre>';

/** marked's GFM output for a task list and a footnote (marked-footnote). */
const MARKDOWN_HTML =
  '<p>Hello<sup><a id="footnote-ref-1" href="#footnote-1" data-footnote-ref aria-describedby="footnote-label">1</a></sup></p>\n<ul>\n<li><input checked="" disabled="" type="checkbox"> done</li>\n<li><input disabled="" type="checkbox"> todo</li>\n</ul>\n<section class="footnotes" data-footnotes>\n<h2 id="footnote-label" class="sr-only">Footnotes</h2>\n<ol>\n<li id="footnote-1">\n<p>Note. <a href="#footnote-ref-1" data-footnote-backref aria-label="Back to reference 1">↩</a></p>\n</li>\n</ol>\n</section>';

/**
 * Inputs the browser used to re-parse into another tree than the server rendered
 * (hydration failure): quirks-mode parsing (M10), unwrapped tags leaving nesting HTML
 * cannot express (M11), `select` content (parsed differently by browsers).
 * [label, input, schema, server output].
 */
const NESTING: ReadonlyArray<
  readonly [string, string, 'default' | 'rich text', string]
> = [
  [
    'p then table (quirks mode nested the table in the p)',
    '<p>intro<table><tbody><tr><td>c</td></tr></tbody></table>',
    'default',
    '<p>intro</p><table><tbody><tr><td>c</td></tr></tbody></table>',
  ],
  ['object: p in p', '<p>a<object><p>b</p></object></p>', 'default', '<p>a</p>'],
  ['button: p in p', '<p>a<button><p>b</p></button></p>', 'default', '<p>a</p>'],
  ['applet: p in p', '<p>a<applet><p>b</p></applet></p>', 'rich text', '<p>a</p>'],
  [
    'nested links (marquee)',
    '<a href="/1">a<marquee><a href="/2">b</a></marquee></a>',
    'default',
    '<a href="/1">a</a>',
  ],
  [
    'nested links (object)',
    '<a href="/1">a<object><a href="/2">b</a></object></a>',
    'rich text',
    '<a href="/1">a</a>',
  ],
  [
    'caption: text in table',
    '<table><caption>cap</caption><tbody><tr><td>d</td></tr></tbody></table>',
    'default',
    '<table><caption>cap</caption><tbody><tr><td>d</td></tr></tbody></table>',
  ],
  [
    'colgroup and col',
    '<table><colgroup><col></colgroup><tbody><tr><td>d</td></tr></tbody></table>',
    'rich text',
    '<table><colgroup><col/></colgroup><tbody><tr><td>d</td></tr></tbody></table>',
  ],
  [
    'tfoot: tr in table',
    '<table><tbody><tr><td>d</td></tr></tbody><tfoot><tr><td>f</td></tr></tfoot></table>',
    'rich text',
    '<table><tbody><tr><td>d</td></tr></tbody><tfoot><tr><td>f</td></tr></tfoot></table>',
  ],
  [
    'select removed with its content',
    '<p>a<select><option>x<p>b</select>c</p>',
    'default',
    '<p>ac</p>',
  ],
];

const render = (html: string, options?: Parameters<typeof renderSafeHtml>[1]) =>
  renderToStaticMarkup(renderSafeHtml(html, options));

describe.each<Parser>(['server', 'browser'])('renderSafeHtml (%s parser)', (name) => {
  beforeEach(() => {
    parser.current = name;
  });

  describe('attack payloads', () => {
    it.each(PAYLOADS)('%s: default schema renders nothing dangerous', (_, html) => {
      expect(dangers(render(html))).toEqual([]);
    });

    it.each(PAYLOADS)('%s: rich-text allowlist renders nothing dangerous', (_, html) => {
      expect(dangers(render(html, RICH_TEXT))).toEqual([]);
    });

    it('keeps no handler, data: or javascript: URL anywhere (rich-text allowlist)', () => {
      const out = PAYLOADS.map(([, html]) => render(html, RICH_TEXT)).join('');
      expect(out).not.toMatch(/javascript:|data:|onerror|ontoggle/i);
    });

    it('mXSS noscript: the would-be element stays escaped attribute text', () => {
      const html = PAYLOADS.find(([name]) => name === 'mXSS noscript')?.[1] ?? '';
      expect(render(html)).toBe(
        '<p title="&lt;/noscript&gt;&lt;img src=x onerror=alert(1)&gt;"></p>'
      );
      expect(render(html, RICH_TEXT)).toBe('<p></p>');
    });

    it('prefixes kept ids and names (DOM clobbering)', () => {
      expect(render('<img id="cookie"><a name="location">x</a>')).toBe(
        '<img id="user-content-cookie" loading="lazy" decoding="async"/><a name="user-content-location">x</a>'
      );
    });
  });

  describe('removed elements leave no text', () => {
    it.each([
      ['style', '<style>body{color:red}</style><p>a</p>'],
      ['xmp', '<xmp><b>x</b></xmp><p>a</p>'],
      ['noscript', '<p>a</p><noscript>enable js</noscript>'],
      ['textarea', '<textarea>t</textarea><p>a</p>'],
      ['title', '<title>t</title><p>a</p>'],
      ['template', '<template><p>t</p></template><p>a</p>'],
      ['iframe', '<iframe>t</iframe><p>a</p>'],
      ['noembed', '<noembed>t</noembed><p>a</p>'],
      ['noframes', '<noframes>t</noframes><p>a</p>'],
      ['script', '<script>t()</script><p>a</p>'],
    ])('%s', (_, html) => {
      expect(render(html)).toBe('<p>a</p>');
      expect(render(html, RICH_TEXT)).toBe('<p>a</p>');
    });

    it('plaintext swallows the rest of the input, which goes with it', () => {
      expect(render('<p>a</p><plaintext><p>b</p>')).toBe('<p>a</p>');
    });
  });

  describe('benign rich text', () => {
    it('survives the rich-text allowlist (images lazy)', () => {
      expect(render(BENIGN, RICH_TEXT)).toBe(
        '<h2>T</h2><p><strong>b</strong> <a href="https://ok.example" target="_blank" rel="noopener">ok</a></p><ul><li>i</li></ul><table><tbody><tr><td colSpan="2">c</td></tr></tbody></table><img src="https://ok.example/a.png" alt="a" loading="lazy" decoding="async"/><pre><code class="language-ts">x</code></pre>'
      );
    });

    it('keeps relative, hash, mailto and tel links; drops other schemes', () => {
      expect(
        render(
          '<a href="/faq">a</a><a href="#s">b</a><a href="mailto:x@ok.example">c</a><a href="tel:+33123456789">t</a><a href="ftp://ok.example">d</a><a href="sms:+33123456789">s</a><a href="data:text/html,x">e</a>'
        )
      ).toBe(
        '<a href="/faq">a</a><a href="#s">b</a><a href="mailto:x@ok.example">c</a><a href="tel:+33123456789">t</a><a>d</a><a>s</a><a>e</a>'
      );
    });

    it('compares schemes case-insensitively (lower-cased in the output)', () => {
      expect(
        render(
          '<a href="Https://ok.example/A">a</a><a href="MAILTO:x@ok.example">b</a><a href="Tel:+33">c</a><a href="JaVaScRiPt:alert(1)">d</a><a href="/x:y">e</a>',
          RICH_TEXT
        )
      ).toBe(
        '<a href="https://ok.example/A">a</a><a href="mailto:x@ok.example">b</a><a href="tel:+33">c</a><a>d</a><a href="/x:y">e</a>'
      );
    });

    it('drops data: and javascript: image sources, and srcset', () => {
      expect(
        render(
          '<picture><source srcset="https://ok.example/b.png 1x, data:image/png;base64,AA 2x"><img src="javascript:alert(1)" alt="a"></picture><img src="data:image/png;base64,AA" alt="b">'
        )
      ).toBe(
        '<img alt="a" loading="lazy" decoding="async"/><img alt="b" loading="lazy" decoding="async"/>'
      );
    });

    it('keeps GFM task lists and footnotes (links follow the prefixed ids)', () => {
      const out = render(MARKDOWN_HTML);
      expect(out).toContain('<li><input disabled="" type="checkbox" checked=""/> done</li>');
      expect(out).toContain('<li><input disabled="" type="checkbox"/> todo</li>');
      expect(out).toContain(
        '<a id="user-content-footnote-ref-1" href="#user-content-footnote-1" data-footnote-ref="" aria-describedby="user-content-footnote-label">1</a>'
      );
      expect(out).toContain('<li id="user-content-footnote-1">');
      expect(out).toContain('href="#user-content-footnote-ref-1"');
    });

    it('renders images lazily, so React emits no image preload', () => {
      const out = render('<p><img src="https://ok.example/a.png" alt="a"></p>');
      expect(out).toBe(
        '<p><img src="https://ok.example/a.png" alt="a" loading="lazy" decoding="async"/></p>'
      );
      expect(out).not.toContain('<link');
    });
  });

  describe('the server HTML parses back to the same tree', () => {
    it.each(NESTING.map(([label, html, schema, expected]) => [label, html, schema, expected] as const))(
      '%s',
      (_, html, schema, expected) => {
        const options = schema === 'rich text' ? RICH_TEXT : undefined;
        const out = render(html, options);
        expect(out).toBe(expected);
        expect(render(out, options)).toBe(out);
      }
    );
  });

  describe('options', () => {
    it('keeps only allowed tags and attributes; content of other tags stays', () => {
      expect(
        render(
          '<p class="c"><a href="https://ok.example" title="t">l</a><em>e</em></p>',
          { allowedTags: ['p', 'a'], allowedAttributes: ['href'] }
        )
      ).toBe('<p><a href="https://ok.example">l</a>e</p>');
    });

    it('throws when the allowlist names a stripped tag or form', () => {
      expect(() => render('<p>a</p>', { allowedTags: ['p', 'style'] })).toThrow(
        'allowedTags cannot include style'
      );
      expect(() => render('<p>a</p>', { allowedTags: ['form'] })).toThrow(
        'allowedTags cannot include form'
      );
    });

    it('throws when the allowlist names srcset (its URLs cannot all be checked)', () => {
      expect(() => render('<p>a</p>', { allowedAttributes: ['src', 'srcset'] })).toThrow(
        'allowedAttributes cannot include srcset'
      );
    });

    it('renders components in place of their tags', () => {
      const Strong = ({ children }: ComponentProps<'strong'>) =>
        createElement('b', { 'data-x': '' }, children);
      expect(render('<p><strong>s</strong></p>', { components: { strong: Strong } })).toBe(
        '<p><b data-x="">s</b></p>'
      );
    });
  });
});

/** hast tree without source positions (only the server parser records them). */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== 'position')
        .map(([key, child]) => [key, shape(child)])
    );
  }
  return value;
}

describe('parseHtml: server and browser entries give the same tree', () => {
  it.each([
    ...PAYLOADS,
    ['benign', BENIGN],
    ['markdown', MARKDOWN_HTML],
    ['orphan cell', '<td>c</td><tr><td>d</td></tr>'],
    ['head content first', '<title>t</title><style>s</style><meta charset="x">text'],
    ...NESTING.map(([label, html]) => [label, html] as const),
    ['own doctype (quirks)', '<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01//EN"><p>a<table></table>'],
    ['plain text', 'Hello, world!'],
    ['empty', ''],
  ])('%s', (_, html) => {
    expect(shape(parseInBrowser(html))).toEqual(shape(parseOnServer(html)));
  });
});
