// packages/components/src/atomic/Floating/__tests__/Floating.test.tsx

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Floating from '../index';
import type { FloatingPlacement } from '../index';

// DOM from the vitest environment; act() without testing-library needs the flag.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let host: HTMLDivElement;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
});

afterEach(() => {
  if (root) act(() => root!.unmount());
  root = undefined;
  host.remove();
  vi.restoreAllMocks();
});

function control() {
  return document.body.querySelector<HTMLDivElement>('.dndev-floating-control');
}

function Page({ placement }: { placement?: FloatingPlacement }) {
  return (
    <>
      <Floating aria-label="Navigation" placement={placement}>
        <a href="/catalogue">Back</a>
      </Floating>
      <p>Product</p>
    </>
  );
}

describe('Floating, top placements (in place, sticky)', () => {
  it('renders in place in the server HTML', () => {
    expect(renderToString(<Page />)).toBe(
      '<div aria-label="Navigation" class="dndev-floating-control" data-placement="top-start"><a href="/catalogue">Back</a></div><p>Product</p>'
    );
    expect(renderToString(<Floating placement="top-end">Help</Floating>)).toBe(
      '<div class="dndev-floating-control" data-placement="top-end">Help</div>'
    );
  });

  it('hydrates server HTML without a mismatch, staying in place', () => {
    host.innerHTML = renderToString(<Page />);
    const ssr = host.querySelector('.dndev-floating-control');
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    act(() => {
      root = hydrateRoot(host, <Page />);
    });
    expect(errors).not.toHaveBeenCalled();
    expect(control()).toBe(ssr);
    expect(control()!.parentElement).toBe(host);
    expect(host.firstElementChild).toBe(control());
  });

  it('defaults to top-start, with its content and passthrough attributes', () => {
    root = createRoot(host);
    act(() =>
      root!.render(
        <Floating className="extra" aria-label="Navigation" id="back">
          <a href="/catalogue">Back</a>
        </Floating>
      )
    );
    const el = control()!;
    expect(el.parentElement).toBe(host);
    expect(el.getAttribute('data-placement')).toBe('top-start');
    expect(el.className).toBe('dndev-floating-control extra');
    expect(el.getAttribute('aria-label')).toBe('Navigation');
    expect(el.id).toBe('back');
    expect(el.querySelector('a')!.getAttribute('href')).toBe('/catalogue');
  });
});

describe('Floating, bottom placements (fixed, portalled)', () => {
  it('renders nothing on the server', () => {
    expect(renderToString(<Page placement="bottom-end" />)).toBe('<p>Product</p>');
    expect(renderToString(<Floating placement="bottom-start">Help</Floating>)).toBe('');
  });

  it('hydrates without a mismatch, then mounts into <body>', () => {
    host.innerHTML = renderToString(<Page placement="bottom-end" />);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    act(() => {
      root = hydrateRoot(host, <Page placement="bottom-end" />);
    });
    expect(errors).not.toHaveBeenCalled();
    expect(control()!.parentElement).toBe(document.body);
    expect(host.contains(control())).toBe(false);
    expect(control()!.getAttribute('data-placement')).toBe('bottom-end');
    expect(control()!.textContent).toBe('Back');
  });

  it('unmounts from <body>', () => {
    root = createRoot(host);
    act(() => root!.render(<Floating placement="bottom-start">Help</Floating>));
    expect(control()!.parentElement).toBe(document.body);
    act(() => root!.unmount());
    root = undefined;
    expect(control()).toBeNull();
  });
});

describe('Floating, bottom placements reserve their size (C43)', () => {
  const reserved = () => document.documentElement.style.getPropertyValue('--floating-block-end-size');

  it('publishes the tallest bottom control on <html> and removes it on unmount', () => {
    let observe: ResizeObserverCallback | undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          observe = callback;
        }
        observe() {}
        disconnect() {}
      }
    );
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(56);
    root = createRoot(host);
    act(() => root!.render(<Floating placement="bottom-end">Help</Floating>));
    act(() => observe!([], {} as ResizeObserver));
    expect(reserved()).toBe('calc(56px + 2 * var(--gap-md))');
    act(() => root!.unmount());
    root = undefined;
    expect(reserved()).toBe('');
    vi.unstubAllGlobals();
  });

  it('publishes the widest bottom-end control as the inline-end reserve (a stuck bar keeps clear of it)', () => {
    let observe: ResizeObserverCallback | undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          observe = callback;
        }
        observe() {}
        disconnect() {}
      }
    );
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(120);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(120);
    const style = () => document.documentElement.style;
    root = createRoot(host);
    act(() => root!.render(<Floating placement="bottom-end">Chat</Floating>));
    act(() => observe!([], {} as ResizeObserver));
    expect(style().getPropertyValue('--floating-inline-end-size')).toBe('calc(120px + var(--gap-md))');
    expect(style().getPropertyValue('--floating-inline-start-size')).toBe('');
    act(() => root!.unmount());
    root = undefined;
    expect(style().getPropertyValue('--floating-inline-end-size')).toBe('');
    vi.unstubAllGlobals();
  });

  it('a sticky bar inside main pads its inline ends by the bottom controls\' reserve', () => {
    const css = readFileSync(resolve(__dirname, '../../../../../ui/src/styles/layout-variables.css'), 'utf8');
    expect(css).toContain('--main-sticky-inline-end: var(--floating-inline-end-size, 0px);');
    expect(css).toContain('--main-sticky-inline-start: var(--floating-inline-start-size, 0px);');
  });

  it('top placements reserve nothing', () => {
    root = createRoot(host);
    act(() => root!.render(<Floating placement="top-start">Back</Floating>));
    expect(reserved()).toBe('');
  });

  it('main adds it to its scroll padding, with the ActionBar', () => {
    const css = readFileSync(resolve(__dirname, '../../../../../ui/src/styles/layout-variables.css'), 'utf8');
    expect(css).toMatch(/main\[role='main'\] \{\s*scroll-padding-block-end: calc\(\s*var\(--action-bar-height, 0px\) \+ var\(--floating-block-end-size, 0px\)\s*\);/);
  });

  it('main reserves it at its end: scrolled to the end, the last content sits above the launcher', () => {
    const css = readFileSync(resolve(__dirname, '../../../../../ui/src/styles/layout-variables.css'), 'utf8');
    expect(css).toMatch(/\);\s*padding-block-end: var\(--floating-block-end-size, 0px\);\s*--main-sticky-block-end/);
  });

  it('a footer inside main takes the reserve as its own padding (no page band under it)', () => {
    const css = readFileSync(resolve(__dirname, '../../../../../ui/src/styles/layout-variables.css'), 'utf8');
    expect(css).toMatch(/main\[role='main'\]:has\(> footer\[role='contentinfo'\]\) \{\s*padding-block-end: 0;/);
    expect(css).toMatch(/main\[role='main'\] > footer\[role='contentinfo'\] \{\s*padding-block-end: var\(--floating-block-end-size, 0px\);\s*\}/);
  });

  it('a sticky bar inside main sticks to the screen bottom, not the reserve above it', () => {
    const css = readFileSync(resolve(__dirname, '../../../../../ui/src/styles/layout-variables.css'), 'utf8');
    expect(css).toContain('--main-sticky-block-end: calc(-1 * var(--floating-block-end-size, 0px));');
  });

  // Regression (UAT 2026-12-01 N3): with a footer inside main, main's block-end padding is 0,
  // but the sticky offset kept the reserve: the "Save" bar stuck ~168px below the screen.
  it('with a footer inside main (no end padding), a sticky bar sticks at bottom 0', () => {
    const css = readFileSync(resolve(__dirname, '../../../../../ui/src/styles/layout-variables.css'), 'utf8');
    expect(css).toMatch(
      /main\[role='main'\]:has\(> footer\[role='contentinfo'\]\) \{\s*padding-block-end: 0;\s*--main-sticky-block-end: 0px;\s*\}/
    );
  });
});

describe('Floating CSS contract', () => {
  const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
  const css = strip(readFileSync(resolve(__dirname, '../Floating.css'), 'utf-8'));
  const sectionCss = strip(
    readFileSync(resolve(__dirname, '../../Section/Section.css'), 'utf-8')
  );

  it('sits on the header layer; logical properties only; no :has() (Safari 14.1)', () => {
    expect(css).toContain('z-index: var(--z-header)');
    expect(css).not.toMatch(/(^|[\s;{])(left|right|top|bottom|width|height|margin-top|margin-bottom)\s*:/m);
    expect(css).not.toMatch(/:has\(/);
  });

  it('gutter is the Section gutter: --section-gutter, the one Section pads its content with', () => {
    expect(css).toMatch(
      /\.dndev-floating-control \{\s*--floating-control-gutter: var\(--section-gutter\);/
    );
    expect(sectionCss).toMatch(
      /\.dndev-section-content \{[^}]*padding-inline: var\(--section-gutter\);/
    );
  });

  it('top placements: sticky --gap-md below the scroll container top, --gap-md above and below, own width', () => {
    expect(css).toMatch(
      /\[data-placement\^='top'\] \{\s*--floating-control-inline-offset: var\(--floating-control-gutter\);\s*position: sticky;\s*inset-block-start: var\(--gap-md\);\s*inline-size: fit-content;\s*margin-block: var\(--gap-md\);\s*\}/
    );
  });

  it('top placements line up with the Section content edge inside PageContainer (which pads --gap-inline-md)', () => {
    expect(css).toMatch(
      /\.dndev-container > \.dndev-floating-control\[data-placement\^='top'\] \{\s*--floating-control-inline-offset: calc\(\s*var\(--floating-control-gutter\) - var\(--gap-inline-md\)\s*\);/
    );
    expect(css).toMatch(
      /\[data-placement='top-start'\] \{\s*margin-inline: var\(--floating-control-inline-offset\) auto;/
    );
    expect(css).toMatch(
      /\[data-placement='top-end'\] \{\s*margin-inline: auto var\(--floating-control-inline-offset\);/
    );
  });

  it('a ghost Section right after a top Floating drops its own top padding', () => {
    expect(sectionCss).toMatch(
      /\.dndev-floating-control\[data-placement\^='top'\]\s*\+\s*\.dndev-section-full-width\[data-tone='ghost'\]\s*>\s*\.dndev-section-content\s*\{\s*padding-top:\s*0;\s*\}/
    );
  });

  it('bottom placements are fixed, clear the ActionBar, the fixed footer row (--footer-row-height) or the bottom safe area', () => {
    expect(css).toMatch(
      /\[data-placement\^='bottom'\] \{[^}]*position: fixed;\s*inset-block-end: calc\(\s*var\(--gap-md\) \+\s*max\(\s*var\(--action-bar-height, 0px\) \+ var\(--footer-row-height, 0px\),\s*env\(safe-area-inset-bottom, 0px\)\s*\)\s*\);/
    );
    expect(css).toMatch(
      /--floating-control-fixed-gutter: max\(\s*var\(--floating-control-gutter\),\s*env\(safe-area-inset-left, 0px\),\s*env\(safe-area-inset-right, 0px\)\s*\);/
    );
    expect(css).toMatch(
      /\[data-placement='bottom-start'\] \{\s*inset-inline-start: calc\(\s*var\(--sidebar-width, 0px\) \+ var\(--floating-control-fixed-gutter\)\s*\);/
    );
    expect(css).toMatch(
      /\[data-placement='bottom-end'\] \{\s*inset-inline-end: var\(--floating-control-fixed-gutter\);/
    );
  });
});

describe('Floating, bottom placements with inPlace (in the server HTML, not portalled)', () => {
  it('renders in the server HTML, and hydrates in place without a mismatch', () => {
    const html = renderToString(
      <Floating placement="bottom-end" inPlace>
        Help
      </Floating>
    );
    expect(html).toBe(
      '<div class="dndev-floating-control" data-placement="bottom-end">Help</div>'
    );
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    host.innerHTML = html;
    const ssr = host.querySelector('.dndev-floating-control');
    act(() => {
      root = hydrateRoot(
        host,
        <Floating placement="bottom-end" inPlace>
          Help
        </Floating>
      );
    });
    expect(error).not.toHaveBeenCalled();
    expect(host.querySelector('.dndev-floating-control')).toBe(ssr);
  });

  it('without inPlace a bottom control is still not in the server HTML (portalled)', () => {
    expect(renderToString(<Floating placement="bottom-end">Help</Floating>)).toBe('');
  });
});
