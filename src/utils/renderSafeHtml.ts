// packages/components/src/utils/renderSafeHtml.ts

/**
 * @fileoverview Untrusted HTML → sanitized React elements (client + server)
 * @description One pipeline on the server, in the browser, on Next and on Vite:
 * parse into a hast tree, sanitize the tree against an allowlist (`hast-util-sanitize`),
 * render it as React elements (`hast-util-to-jsx-runtime` + `react/jsx-runtime`).
 * No DOM sanitizer, no jsdom, no `dangerouslySetInnerHTML`: React builds every element
 * and escapes every text, so what the server renders is what the browser hydrates.
 *
 * Only the parse step differs, by export condition (`@donotdev/components/parse-html`):
 * parse5 on the server (`parseHtml.server.ts`), the browser's own parser on an inert
 * document in the browser (`parseHtml.browser.ts`). Both parse the input as a document
 * body, in no-quirks mode as the page, with scripting disabled. What would make the
 * browser build another tree is not rendered: `select` (its content is parsed
 * differently by browsers) and the tags whose unwrapping leaves nesting HTML cannot
 * express are removed with their content; table parts are kept.
 *
 * Proven: in Chromium, the server's HTML hydrates without a React error for the known
 * regressions, the attack payloads and seeded tag soup, with the default schema and the
 * CRUD rich-text allowlist (`tests/safe-html/run.ts`); unit tests check both entries
 * and the round trip on parse5. Known gaps (hydration error, React re-renders on the
 * client): a list item or heading inside an unwrapped sectioning element inside another
 * (`<li>a<aside><li>b`, `<h1>a<aside><h2>b`); a `select` holding a `textarea` or
 * `keygen` (parse5 ends the `select` there, Chromium does not); a custom `allowedTags`
 * without a table's row groups (`tr` left directly in `table`). Not proven on WebKit /
 * Gecko.
 *
 * @version 0.5.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import type { ComponentType, JSX, Key, ReactNode } from 'react';

import { defaultSchema, sanitize } from 'hast-util-sanitize';
import type { Schema } from 'hast-util-sanitize';
import { toJsxRuntime } from 'hast-util-to-jsx-runtime';
import { find, html as htmlInfo } from 'property-information';

import { parseHtml } from '@donotdev/components/parse-html';

type HastRoot = ReturnType<typeof parseHtml>;
type HastContent = HastRoot['children'][number];
type HastElement = Extract<HastContent, { type: 'element' }>;

/**
 * Removed with their whole content:
 * - raw-text and embedding elements: an unwrapped `<style>` or `<xmp>` would otherwise
 *   show its source as text;
 * - `object`, `applet`, `marquee`, `button`: the parser lets a `<p>` or `<a>` nest
 *   inside them within another `<p>` or `<a>`; unwrapped, they would leave a `p` in a
 *   `p` or an `a` in an `a`, which the browser re-parses into another tree (hydration
 *   failure);
 * - `select`: browsers parse its content differently from parse5 (customizable select).
 */
const STRIPPED_TAGS = [
  'script',
  'style',
  'xmp',
  'noscript',
  'textarea',
  'title',
  'template',
  'iframe',
  'noembed',
  'noframes',
  'plaintext',
  'object',
  'applet',
  'marquee',
  'button',
  'select',
] as const;

/** Never rendered, whatever the allowlist: stripped tags and `form` (phishing). */
const FORBIDDEN_TAGS: readonly string[] = [...STRIPPED_TAGS, 'form'];

/**
 * Never kept, whatever the allowlist: `srcset` is a list of URLs, and the scheme check
 * sees only its first one (`https://a.png 1x, data:… 2x` would pass).
 */
const FORBIDDEN_ATTRIBUTES: readonly string[] = ['srcset'];

/**
 * Table parts kept with `table`: unwrapped, their content (a caption's text, a
 * `tfoot`'s rows) would sit directly in the `table`, which the browser re-parses into
 * another tree (hydration failure).
 */
const TABLE_PARTS = ['caption', 'colgroup', 'col'];

/**
 * GitHub's tag list, without `picture` / `source` (their only attribute is `srcset`),
 * plus {@link TABLE_PARTS}.
 */
const TAG_NAMES = defaultSchema.tagNames
  ?.filter((tag) => tag !== 'picture' && tag !== 'source')
  .concat(TABLE_PARTS);
if (!TAG_NAMES) {
  throw new Error('renderSafeHtml: hast-util-sanitize has no default tag list');
}

/** URL schemes kept per URL property; relative URLs and `#fragment` always pass. */
const WEB_URL = ['http', 'https'];

/** Prefix of every kept `id` / `name` (DOM clobbering: `id="cookie"`). */
const CLOBBER_PREFIX = 'user-content-';

/**
 * Base schema: GitHub's (`defaultSchema`: no `form`, no `style` attribute, GFM
 * task-list checkboxes as disabled `input`s, `id` / `name` prefixed with
 * {@link CLOBBER_PREFIX} against DOM clobbering), with the strip list above, no
 * `picture` / `source`, the table parts, and URLs limited to http(s) (plus `mailto:`
 * and `tel:` links): no `javascript:`, no `data:`. Schemes are compared lower-cased
 * ({@link lowerCaseSchemes}).
 */
const BASE_SCHEMA: Schema = {
  ...defaultSchema,
  clobberPrefix: CLOBBER_PREFIX,
  strip: [...STRIPPED_TAGS],
  tagNames: TAG_NAMES,
  protocols: {
    cite: WEB_URL,
    href: [...WEB_URL, 'mailto', 'tel'],
    longDesc: WEB_URL,
    src: WEB_URL,
  },
};

/** Restricts what survives sanitization. Omitted = the base schema (GitHub's). */
export interface SafeHtmlOptions {
  /**
   * Only these tags are kept; the content of other tags is kept as their children
   * (the stripped tags lose their content). A stripped tag or `form` throws.
   */
  allowedTags?: readonly string[];
  /**
   * Only these attributes are kept, on every allowed tag. HTML attribute names
   * (`class`, `colspan`, `aria-label`). URL attributes keep their scheme check.
   * `srcset` throws.
   */
  allowedAttributes?: readonly string[];
}

/**
 * Components rendered in place of HTML elements, by tag name (as the `components`
 * option of react-markdown). Each receives the element's React props (sanitized,
 * React-cased: `className`, `colSpan`) and its rendered children.
 */
export type SafeHtmlComponents = {
  [Tag in keyof JSX.IntrinsicElements]?: ComponentType<
    JSX.IntrinsicElements[Tag]
  >;
};

/** Options of {@link renderSafeHtml}. */
export interface RenderSafeHtmlOptions extends SafeHtmlOptions {
  /** Elements to render with your own components (e.g. `a` → a router link). */
  components?: SafeHtmlComponents;
}

/** Schema for the given options: the base schema, narrowed. */
function schemaFor({ allowedTags, allowedAttributes }: SafeHtmlOptions): Schema {
  if (!allowedTags && !allowedAttributes) return BASE_SCHEMA;
  const forbiddenTags = allowedTags?.filter((tag) =>
    FORBIDDEN_TAGS.includes(tag)
  );
  if (forbiddenTags?.length) {
    throw new Error(
      `renderSafeHtml: allowedTags cannot include ${forbiddenTags.join(', ')}`
    );
  }
  const forbiddenAttributes = allowedAttributes?.filter((name) =>
    FORBIDDEN_ATTRIBUTES.includes(name.toLowerCase())
  );
  if (forbiddenAttributes?.length) {
    throw new Error(
      `renderSafeHtml: allowedAttributes cannot include ${forbiddenAttributes.join(', ')}`
    );
  }
  return {
    ...BASE_SCHEMA,
    ...(allowedTags && { tagNames: [...allowedTags] }),
    ...(allowedAttributes && {
      attributes: {
        '*': allowedAttributes.map((name) => find(htmlInfo, name).property),
      },
    }),
  };
}

/** Every element of the tree, depth first. */
function* elements(nodes: readonly HastContent[]): Generator<HastElement> {
  for (const node of nodes) {
    if (node.type !== 'element') continue;
    yield node;
    yield* elements(node.children);
  }
}

/** Properties whose URL scheme the schema checks. */
const URL_PROPERTIES = Object.keys(BASE_SCHEMA.protocols ?? {});

/**
 * Before sanitizing: lower-cases the scheme of every checked URL property, as browsers
 * read it (`Https://`, `MAILTO:` pass; `JaVaScRiPt:` stays refused). A scheme is what
 * precedes the first `:` when no `/`, `?` or `#` comes before it, as
 * `hast-util-sanitize` decides, which compares schemes case-sensitively.
 */
function lowerCaseSchemes(tree: HastRoot): void {
  for (const element of elements(tree.children)) {
    for (const name of URL_PROPERTIES) {
      const url = element.properties[name];
      if (typeof url !== 'string') continue;
      const colon = url.indexOf(':');
      if (colon < 0 || /[/?#]/.test(url.slice(0, colon))) continue;
      element.properties[name] = url.slice(0, colon).toLowerCase() + url.slice(colon);
    }
  }
}

/**
 * After sanitizing:
 * - images load lazily: React 19 preloads every eager `<img>` it renders
 *   (`<link rel="preload" as="image">`), rich text would preload all its images;
 * - an in-page link whose target id got the anti-clobbering prefix follows it
 *   (`href="#fn-1"` → `#user-content-fn-1` when `user-content-fn-1` is in the content:
 *   footnotes keep working without script).
 */
function finish(tree: HastRoot): void {
  const ids = new Set<string>();
  for (const element of elements(tree.children)) {
    const { id } = element.properties;
    if (typeof id === 'string') ids.add(id);
  }
  for (const element of elements(tree.children)) {
    if (element.tagName === 'img') {
      element.properties.loading = 'lazy';
      element.properties.decoding = 'async';
    }
    const { href } = element.properties;
    if (
      element.tagName === 'a' &&
      typeof href === 'string' &&
      href.startsWith('#') &&
      ids.has(CLOBBER_PREFIX + href.slice(1))
    ) {
      element.properties.href = `#${CLOBBER_PREFIX}${href.slice(1)}`;
    }
  }
}

/** `react/jsx-runtime`'s factory, typed for element types read from the tree. */
type ElementFactory = (
  type: unknown,
  props: unknown,
  key?: Key
) => ReturnType<typeof jsx>;

// why: the types passed are tags of the sanitized tree, the map's components and
// Fragment; React rejects anything else when it renders
const JSX_FACTORY = jsx as ElementFactory;
const JSXS_FACTORY = jsxs as ElementFactory;

/** Element factory that renders `components` in place of their tags. */
function createWith(
  factory: ElementFactory,
  components: SafeHtmlComponents
): ElementFactory {
  const byTag = new Map<string, unknown>(Object.entries(components));
  return (type, props, key) => {
    if (type === Fragment) return factory(type, props, key);
    if (typeof type !== 'string') {
      throw new Error('renderSafeHtml: unexpected element type');
    }
    return factory(byTag.has(type) ? byTag.get(type) : type, props, key);
  };
}

/**
 * Render untrusted HTML as React elements, sanitized. Removes scripts, event
 * handlers, styles, forms, embeds, `select`, `button`, `javascript:` and `data:` URLs
 * (schemes compared case-insensitively) and every tag or attribute outside the
 * allowlist; images get `loading="lazy"` and `decoding="async"`. Same result on the
 * server and in the browser (limits: see the file overview).
 *
 * @param html - Untrusted HTML
 * @param options - Allowlist (default: GitHub's schema) and component overrides
 * @returns React elements (a fragment)
 *
 * @example
 * ```tsx
 * <Stack>{renderSafeHtml(post.body, { components: { a: AppLink } })}</Stack>
 * ```
 */
export function renderSafeHtml(
  html: string,
  options: RenderSafeHtmlOptions = {}
): ReactNode {
  const parsed = parseHtml(html);
  lowerCaseSchemes(parsed);
  const tree = sanitize(parsed, schemaFor(options));
  if (tree.type !== 'root') {
    throw new Error('renderSafeHtml: sanitizing did not return a root');
  }
  finish(tree);
  const components = options.components ?? {};
  return toJsxRuntime(tree, {
    Fragment,
    jsx: createWith(JSX_FACTORY, components),
    jsxs: createWith(JSXS_FACTORY, components),
  });
}
