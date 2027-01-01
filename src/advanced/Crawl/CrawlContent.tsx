'use client';

/**
 * @fileoverview CrawlContent - Heavy 3D animation content (lazy loaded)
 * @description Contains the 3D perspective animation, starfield, and text crawl.
 * Lazy loaded after user clicks play to keep initial bundle small.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  useMemo,
  type ReactNode,
  type CSSProperties,
  isValidElement,
} from 'react';

const isClient = () =>
  typeof window !== 'undefined' && typeof document !== 'undefined';

import { parseHtml } from './utils/parseHtml';
import { useComponentTranslate } from '../../utils/translator';

/** Props for the internal CrawlContent renderer. */
export interface CrawlContentProps {
  /** Optional title rendered at the start of the crawl */
  title?: ReactNode | string;
  /** Main crawl content */
  content: ReactNode | string | string[];
  /** Duration of the crawl animation in seconds */
  duration?: number;
  /** Height of the content area in viewport units */
  contentHeight?: string;
  /** Tilt angle for the 3D perspective effect */
  tiltAngle?: number;
  /** Callback when animation is paused */
  onPause?: () => void;
  /** Callback when animation resumes */
  onResume?: () => void;
}

/**
 * Heavy 3D crawl animation content - lazy loaded
 */
const CrawlContent = ({
  content,
  title,
  duration = 26,
  contentHeight = '150vh',
  tiltAngle,
  onPause,
  onResume,
}: CrawlContentProps) => {
  const translate = useComponentTranslate();
  const textRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  const renderStringAsParagraphs = (value: string) => {
    if (!value || typeof value !== 'string') return null;
    const blocks = value
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .filter((block) => block.length > 0);
    return blocks.map((block, idx) => (
      <p key={`p-${idx}`}>
        {parseHtml(block, {
          allowedTags: ['u', 'br', 'i', 'em', 'strong', 'b'],
        })}
      </p>
    ));
  };

  const resolvedTitle = useMemo(() => {
    if (!title) return null;
    return typeof title === 'string' ? (
      <h2 className="dndev-crawl-title">
        {parseHtml(title, {
          allowedTags: ['u', 'br', 'i', 'em', 'strong', 'b'],
        })}
      </h2>
    ) : (
      title
    );
  }, [title]);

  const resolvedContent = useMemo(() => {
    if (isValidElement(content)) return content;
    if (Array.isArray(content)) {
      return (content as ReactNode[]).map((item, idx) => {
        if (typeof item !== 'string')
          return <Fragment key={`c-${idx}`}>{item}</Fragment>;
        const text = item.trim();
        return text ? (
          <p key={`c-${idx}`}>
            {parseHtml(text, {
              allowedTags: ['u', 'br', 'i', 'em', 'strong', 'b'],
            })}
          </p>
        ) : null;
      });
    }
    if (typeof content === 'string') {
      return renderStringAsParagraphs(content);
    }
    return content as ReactNode;
  }, [content]);

  const animationStyle = useMemo(() => {
    const style: CSSProperties & { [key: string]: string } = {
      '--crawl-content-height': contentHeight,
      animationName: 'dndev-crawl-animation',
      animationDuration: `${duration}s`,
      animationTimingFunction: 'linear',
      animationIterationCount: 'infinite',
      animationFillMode: 'forwards',
      animationPlayState: isPaused ? 'paused' : 'running',
    };

    if (tiltAngle !== undefined) {
      style['--crawl-tilt'] = `${tiltAngle}deg`;
    }

    return style;
  }, [isPaused, duration, contentHeight, tiltAngle]);

  useEffect(() => {
    if (!isClient() || !textRef.current) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => {
      if (mediaQuery.matches && textRef.current) {
        textRef.current.classList.add('dndev-crawl-reduced-motion');
      }
    };

    handleChange();
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const handleClick = () => {
    if (isPaused) {
      setIsPaused(false);
      onResume?.();
    } else {
      setIsPaused(true);
      onPause?.();
    }
  };

  return (
    <>
      <div className="dndev-crawl-3d-container" onClick={handleClick}>
        <div
          ref={textRef}
          className="dndev-crawl-text"
          style={{
            ...animationStyle,
            willChange: !isPaused ? 'transform' : 'auto',
          }}
        >
          <div className="dndev-crawl-content">
            {resolvedTitle}
            {resolvedContent}
          </div>
        </div>
      </div>

      <div
        className="dndev-crawl-control"
        data-paused={isPaused}
        onClick={handleClick}
      >
        <button
          type="button"
          aria-label={translate(isPaused ? 'crawl.resume' : 'crawl.pause')}
        >
          <svg width="48" height="48" viewBox="0 0 24 24" fill="white">
            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
          </svg>
        </button>
      </div>

      <div className="dndev-crawl-stars">
        <div className="dndev-crawl-stars-layer-1" />
        <div className="dndev-crawl-stars-layer-2" />
        <div className="dndev-crawl-stars-layer-3" />
      </div>
    </>
  );
};

export default CrawlContent;
