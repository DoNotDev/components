// packages/components/src/utils/parseHtml.server.ts

/**
 * @fileoverview HTML parser, server entry (parse5)
 * @description Entry of `@donotdev/components/parse-html` for every condition but
 * `browser`: SSR, server components, tests, React Native. Parses with parse5, the
 * WHATWG HTML parser, through `hast-util-from-html`: no DOM, no jsdom. Without the
 * `node` condition (React Native) vfile uses its browser shims: no Node built-in.
 *
 * Same algorithm as the browser entry (`parseHtml.browser.ts`, the browser's own
 * parser): the input is parsed as a whole document with scripting disabled, in
 * no-quirks mode (`<!DOCTYPE html>` prefixed, as on the page that hydrates it), and
 * the content is the children of `document.body` (the `body`, or the `frameset` of a
 * frameset document). Body parsing, not fragment parsing: an orphan `<td>` or `<tr>` is
 * dropped here as it would be when the browser parses the server's HTML. Without the
 * doctype the input parsed in quirks mode, where `<p>a<table>` nests the table in the
 * paragraph; the standards-mode page then built another tree from the server's HTML.
 *
 * @version 0.3.0
 * @since 0.2.5
 * @author AMBROISE PARK Consulting
 */

import { fromHtml } from 'hast-util-from-html';

/** hast root holding the parsed body content. */
type HastRoot = ReturnType<typeof fromHtml>;
type HastContent = HastRoot['children'][number];
type HastElement = Extract<HastContent, { type: 'element' }>;

/** First child element named one of `tagNames`; throws when there is none. */
function childElement(
  children: readonly HastContent[],
  tagNames: readonly string[]
): HastElement {
  for (const node of children) {
    if (node.type === 'element' && tagNames.includes(node.tagName)) return node;
  }
  throw new Error(
    `parseHtml: the parsed document has no <${tagNames.join('> or <')}> element`
  );
}

/** Parses in no-quirks mode, as the page does (a second doctype in the input is ignored). */
const DOCTYPE = '<!DOCTYPE html>';

/**
 * Parse untrusted HTML into a hast tree (unsanitized), in no-quirks mode. Nothing runs
 * and nothing loads: parse5 only builds a tree.
 *
 * @param html - HTML to parse
 * @returns hast root with the body content
 */
export function parseHtml(html: string): HastRoot {
  const document = fromHtml(DOCTYPE + html);
  const root = childElement(document.children, ['html']);
  const body = childElement(root.children, ['body', 'frameset']);
  return { type: 'root', children: body.children };
}
