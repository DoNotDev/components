'use client';

/**
 * @fileoverview Code Display Component
 * @description Professional IDE-style code display component with Shiki syntax highlighting
 *
 * Gracefully degrades to basic <pre><code> if shiki is not installed.
 * To enable syntax highlighting: npm install shiki
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { useEffect, useMemo, useState } from 'react';

import CopyToClipboard from '../../atomic/CopyToClipboard';
import ScrollArea from '../../atomic/ScrollArea';
import Stack from '../../atomic/Stack';
import Text from '../../atomic/Text';
import { cn } from '../../utils/helpers';
import { useIsDark } from '../../utils/isDark';

/** Minimal shape of Shiki's HighlighterGeneric — avoids hard dependency on shiki types */
interface Highlighter {
  getLoadedLanguages(): string[];
  codeToHtml(code: string, options: { lang: string; theme: string }): string;
}

let highlighterPromise: Promise<Highlighter | null> | null = null;

/** Builds the Shiki highlighter; null when it is not installed or fails to load. */
async function createHighlighter(): Promise<Highlighter | null> {
  try {
    const [
      { createHighlighterCore },
      { createJavaScriptRegexEngine },
      darkThemeModule,
      lightThemeModule,
      ...langModules
    ] = await Promise.all([
      import('shiki/core'),
      import('shiki/engine/javascript'),
      import('shiki/themes/github-dark.mjs'),
      import('shiki/themes/github-light.mjs'),
      import('shiki/langs/typescript.mjs'),
      import('shiki/langs/tsx.mjs'),
      import('shiki/langs/javascript.mjs'),
      import('shiki/langs/jsx.mjs'),
      import('shiki/langs/json.mjs'),
      import('shiki/langs/css.mjs'),
      import('shiki/langs/html.mjs'),
      import('shiki/langs/bash.mjs'),
      import('shiki/langs/sql.mjs'),
      import('shiki/langs/yaml.mjs'),
      import('shiki/langs/markdown.mjs'),
    ]);

    return await createHighlighterCore({
      themes: [darkThemeModule.default, lightThemeModule.default],
      langs: langModules.map((m) => m.default),
      engine: createJavaScriptRegexEngine(),
    });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      if (
        error instanceof Error &&
        (error.message.includes("Cannot find module 'shiki'") ||
          error.message.includes('Failed to fetch dynamically imported module'))
      ) {
        console.info(
          '[Code] Shiki not available. Using Text code variant fallback. To enable syntax highlighting: npm install shiki'
        );
      } else {
        console.warn('[Code] Failed to initialize Shiki:', error);
      }
    }
    return null;
  }
}

/** The one highlighter shared by every code block of the page; a failed load is retried by the next block. */
function loadHighlighter(): Promise<Highlighter | null> {
  highlighterPromise ??= createHighlighter().then((shiki) => {
    if (!shiki) highlighterPromise = null;
    return shiki;
  });
  return highlighterPromise;
}

/** Props for the Code component -- syntax-highlighted code block. */
export interface CodeProps {
  /**
   * Code content to display
   */
  children: string;
  /**
   * Programming language for syntax highlighting
   * @default 'tsx'
   */
  language?: string;
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Show line numbers
   * @default true
   */
  showLineNumbers?: boolean;
  /**
   * Enable word wrapping for long lines
   * @default false
   */
  wrapLines?: boolean;
  /**
   * Show copy button
   * @default true
   */
  showCopyButton?: boolean;
  /**
   * Callback when copy button is clicked
   */
  onCopy?: (code: string) => void;
  /**
   * Compact/minimalist mode - hides header, reduces padding, hides copy button
   * @default false
   */
  compact?: boolean;
}

/**
 * Professional IDE-style code display component with Shiki syntax highlighting
 *
 * Features:
 * - Shiki-based syntax highlighting (better quality, smaller bundle)
 * - Lazy-loaded highlighter (zero bundle impact until used)
 * - CSR/SSR safe with proper hydration handling
 * - IDE-style appearance with traffic lights
 * - Copy to clipboard functionality
 * - Line numbers and responsive design
 * - 100% Lighthouse compliant when lazy-loaded
 *
 * @example
 * ```tsx
 * <div style={{ maxHeight: '24rem' }}>
 * <Code language="tsx">
 * {`const MyComponent = () => {
 * return <div>Hello World</div>;
 * };`}
 * </Code>
 * </div>
 * ```
 */
function Code({
  children,
  language = 'tsx',
  className,
  showLineNumbers = true,
  wrapLines = false,
  showCopyButton = true,
  onCopy,
  compact = false,
}: CodeProps) {
  const [isClient, setIsClient] = useState(false);
  const [highlighter, setHighlighter] = useState<Highlighter | null>(null);

  const isDarkMode = useIsDark();

  const code = children.trim();
  const lines = code.split('\n');

  useEffect(() => {
    let mounted = true;
    void loadHighlighter().then((shiki) => {
      if (mounted) setHighlighter(shiki);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const highlightedCode = useMemo(() => {
    if (!code || !highlighter) {
      return null;
    }

    try {
      const theme = isDarkMode ? 'github-dark' : 'github-light';
      const lang = language || 'text';

      if (!highlighter.getLoadedLanguages().includes(lang)) {
        if (process.env.NODE_ENV === 'development') {
          console.warn(`[Code] Language '${language}' not supported by Shiki`);
        }
        return null;
      }

      const html = highlighter.codeToHtml(code, {
        lang,
        theme,
      });

      const inner = html
        .replace(/^<pre[^>]*><code[^>]*>/, '')
        .replace(/<\/code><\/pre>$/, '')
        .replace(/\n/g, '');

      return inner;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.warn(
          `[Code] Failed to highlight code for language: ${language}`,
          error
        );
      }
      return null;
    }
  }, [code, language, highlighter, isDarkMode]);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <Stack
      gap="none"
      className={cn('dndev-code dndev-surface', className)}
      data-glow="blank"
      data-compact={compact}
    >
      {!compact && (
        <div className="dndev-code-header">
          <Stack direction="row" align="center" justify="between">
            <Stack direction="row" align="center" gap="tight">
              <div className="dndev-code-traffic-lights">
                <div className="dndev-code-traffic-light" data-color="red" />
                <div className="dndev-code-traffic-light" data-color="yellow" />
                <div className="dndev-code-traffic-light" data-color="green" />
              </div>
              <Text as="span" className="dndev-code-language">
                {language}
              </Text>
              <Text as="span" className="dndev-code-line-count">
                {lines.length} line{lines.length !== 1 ? 's' : ''}
              </Text>
            </Stack>
            {showCopyButton && isClient && (
              <CopyToClipboard text={children} onCopy={onCopy} />
            )}
          </Stack>
        </div>
      )}

      <ScrollArea
        className="dndev-code-content"
        showHorizontal={!wrapLines}
        showVertical={true}
      >
        <pre
          dir="ltr"
          className="dndev-code-pre"
          data-wrap={wrapLines}
          data-compact={compact}
        >
          {showLineNumbers ? (
            <Stack direction="row" gap="none">
              <div className="dndev-code-line-numbers">
                {lines.map((_, index) => (
                  <div key={index} className="dndev-code-line-number">
                    {String(index + 1).padStart(2, ' ')}
                  </div>
                ))}
              </div>
              {highlightedCode ? (
                <code
                  className="dndev-code-code"
                  dangerouslySetInnerHTML={{ __html: highlightedCode }}
                />
              ) : (
                <code className="dndev-code-code">
                  {lines.map((line, index) => (
                    <Text
                      key={index}
                      as="code"
                      variant="code"
                      style={{
                        display: 'block',
                        background: 'transparent',
                        padding: 0,
                        lineHeight: 1.5,
                      }}
                    >
                      {line || '\u00A0'}
                    </Text>
                  ))}
                </code>
              )}
            </Stack>
          ) : highlightedCode ? (
            <code
              className="dndev-code-code"
              dangerouslySetInnerHTML={{ __html: highlightedCode }}
            />
          ) : (
            <code className="dndev-code-code">
              {lines.map((line, index) => (
                <Text
                  key={index}
                  as="code"
                  variant="code"
                  style={{
                    display: 'block',
                    background: 'transparent',
                    padding: 0,
                  }}
                >
                  {line || '\u00A0'}
                </Text>
              ))}
            </code>
          )}
        </pre>
      </ScrollArea>
    </Stack>
  );
}

export default Code;
