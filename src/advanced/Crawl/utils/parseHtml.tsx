/**
 * @fileoverview HTML Parser Utility
 * @description Parse simple HTML tags into React components. Provides safe HTML parsing with configurable allowed tags and line break preservation.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { createElement, type ReactNode } from 'react';

/**
 * Supported HTML tags for parsing
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export type SupportedHtmlTag = 'p' | 'br' | 'u' | 'i' | 'em' | 'strong' | 'b';

/**
 * Options for HTML parsing
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export interface ParseHtmlOptions {
  /** Allowed HTML tags to parse */
  allowedTags?: SupportedHtmlTag[];
  /** Whether to preserve line breaks as <br/> tags */
  preserveLineBreaks?: boolean;
  /** Custom class names for parsed elements */
  className?: string;
}

/**
 * Parse HTML string into React components. Tags nest; a tag that is not allowed is left out and
 * its text kept; a tag never closed ends with its parent.
 *
 * @param html - HTML string to parse
 * @param options - Parsing options
 * @returns Array of React elements
 *
 * @example
 * ```tsx
 * const html = "Hello <u>world</u> and <i>italic</i> text";
 * const elements = parseHtml(html);
 * // Returns: [React.Fragment with "Hello ", <u>world</u>, " and ", <i>italic</i>, " text"]
 * ```
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export function parseHtml(
  html: string,
  options: ParseHtmlOptions = {}
): ReactNode[] {
  const {
    allowedTags = ['p', 'br', 'u', 'i', 'em', 'strong', 'b'],
    preserveLineBreaks = true,
    className,
  } = options;

  if (!html || typeof html !== 'string') {
    return [];
  }

  const source = preserveLineBreaks ? html.replace(/\n/g, '<br/>') : html;
  const parts = source.split(/(<[^>]+>)/);
  const root: ReactNode[] = [];
  const open: { tagName: SupportedHtmlTag; children: ReactNode[] }[] = [];
  let key = 0;

  const add = (node: ReactNode) => (open.at(-1)?.children ?? root).push(node);
  const closeLast = () => {
    const element = open.pop();
    if (element) add(createHtmlElement(element.tagName, element.children, className, key++));
  };

  parts.forEach((part, i) => {
    if (i % 2 === 0) {
      if (part) add(part);
      return;
    }
    const tag = part.match(/^<(\/?)(\w+)[^>]*?(\/?)>$/);
    const tagName = tag?.[2]?.toLowerCase();
    if (!tag || !tagName || !isAllowedTag(tagName, allowedTags)) return;

    if (tag[1]) {
      const depth = open
        .map((element) => element.tagName)
        .lastIndexOf(tagName);
      while (depth >= 0 && open.length > depth) closeLast();
    } else if (tagName === 'br' || tag[3]) {
      add(createHtmlElement(tagName, [], className, key++));
    } else {
      open.push({ tagName, children: [] });
    }
  });
  while (open.length > 0) closeLast();

  return root;
}

/**
 * Narrows a lowercased tag name to an allowed SupportedHtmlTag
 */
function isAllowedTag(
  tagName: string,
  allowedTags: readonly SupportedHtmlTag[]
): tagName is SupportedHtmlTag {
  const allowed: readonly string[] = allowedTags;
  return allowed.includes(tagName);
}

/**
 * Create a React element for the given HTML tag
 */
function createHtmlElement(
  tagName: SupportedHtmlTag,
  children: ReactNode[],
  className?: string,
  key?: number
): ReactNode {
  const props: { key?: number; className?: string } = { key };
  if (className) {
    props.className = className;
  }

  switch (tagName) {
    case 'p':
      return createElement('p', props, ...children);
    case 'br':
      return createElement('br', props);
    case 'u':
      return createElement('u', props, ...children);
    case 'i':
    case 'em':
      return createElement('em', props, ...children);
    case 'strong':
    case 'b':
      return createElement('strong', props, ...children);
    default:
      return children;
  }
}
