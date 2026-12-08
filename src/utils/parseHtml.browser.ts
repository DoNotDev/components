// packages/components/src/utils/parseHtml.browser.ts

/**
 * @fileoverview HTML parser, browser entry (native parser)
 * @description Entry of `@donotdev/components/parse-html` for the `browser` export
 * condition. Parses with the browser's own HTML parser (`DOMParser`) and converts the
 * result with `hast-util-from-dom`: parse5 never ships to the browser.
 *
 * Inert: a `DOMParser` document has no browsing context, so nothing in the input runs
 * or loads (no script, no event handler, no image or other fetch) while it is parsed.
 *
 * Same algorithm as the server entry (`parseHtml.server.ts`, parse5): the input is
 * parsed as a whole document with scripting disabled, in no-quirks mode
 * (`<!DOCTYPE html>` prefixed, as on the page), and the content is the children of
 * `document.body`.
 *
 * @version 0.3.0
 * @since 0.2.5
 * @author AMBROISE PARK Consulting
 */

import { fromDom } from 'hast-util-from-dom';

/** hast root holding the parsed body content. */
type HastRoot = Extract<ReturnType<typeof fromDom>, { type: 'root' }>;

/** Parses in no-quirks mode, as the page does (a second doctype in the input is ignored). */
const DOCTYPE = '<!DOCTYPE html>';

/**
 * Parse untrusted HTML into a hast tree (unsanitized), on an inert document, in
 * no-quirks mode.
 *
 * @param html - HTML to parse
 * @returns hast root with the body content
 */
export function parseHtml(html: string): HastRoot {
  const body = new DOMParser().parseFromString(DOCTYPE + html, 'text/html').body;
  if (!body) {
    throw new Error('parseHtml: the parsed document has no <body> element');
  }
  const tree = fromDom(body);
  if (tree.type !== 'element') {
    throw new Error('parseHtml: the parsed <body> did not convert to an element');
  }
  return { type: 'root', children: tree.children };
}
