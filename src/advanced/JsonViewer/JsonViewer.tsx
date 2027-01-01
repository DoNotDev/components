'use client';

/**
 * @fileoverview JSON Viewer Component
 * @description Interactive JSON viewer with collapsible nodes, syntax highlighting, and copy functionality
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { Copy, ChevronRight, ChevronDown } from 'lucide-react';
import { useState } from 'react';

import Button, { BUTTON_VARIANT } from '../../atomic/Button';
import { cn } from '../../utils/helpers';
import { useComponentTranslate } from '../../utils/translator';

/** Props for the JsonViewer component -- collapsible JSON tree viewer. */
export interface JsonViewerProps {
  /** JSON data to display */
  data: unknown;

  /** Maximum depth to expand by default */
  defaultDepth?: number;

  /** Show copy button */
  showCopyButton?: boolean;

  /** Custom className */
  className?: string;

  /** Collapse all by default */
  collapsed?: boolean;
}

/** Nodes open before the user toggles them: down to `defaultDepth`, all, or none. */
type InitialNodes = 'depth' | 'all' | 'none';

interface JsonNodeProps {
  data: unknown;
  keyName?: string;
  depth: number;
  defaultDepth: number;
  path: string;
  initialNodes: InitialNodes;
  onToggle: (path: string, expanded: boolean) => void;
  toggledPaths: Record<string, boolean>;
}

const copyValue = (_key: string, value: unknown) =>
  typeof value === 'bigint' ? value.toString() : value;

const JsonNode = ({
  data,
  keyName,
  depth,
  defaultDepth,
  path,
  initialNodes,
  onToggle,
  toggledPaths,
}: JsonNodeProps) => {
  const translate = useComponentTranslate();
  const isExpanded =
    toggledPaths[path] ??
    (initialNodes === 'all' ||
      (initialNodes === 'depth' && depth < defaultDepth));
  const isObject =
    typeof data === 'object' &&
    data !== null &&
    !Array.isArray(data) &&
    !(data instanceof Date);
  const isArray = Array.isArray(data);
  const isExpandable = isObject || isArray;
  const isEmpty = isObject
    ? Object.keys(data as Record<string, unknown>).length === 0
    : isArray
      ? (data as unknown[]).length === 0
      : false;

  const getValueColor = (value: unknown): string => {
    if (value === null || value === undefined) return 'dndev-json-value-null';
    if (typeof value === 'string' || value instanceof Date)
      return 'dndev-json-value-string';
    if (typeof value === 'number' || typeof value === 'bigint')
      return 'dndev-json-value-number';
    if (typeof value === 'boolean') return 'dndev-json-value-boolean';
    return 'dndev-json-value';
  };

  const formatValue = (value: unknown): string =>
    typeof value === 'string' || value instanceof Date
      ? JSON.stringify(value)
      : String(value);

  if (!isExpandable) {
    return (
      <div className="dndev-json-node">
        {keyName && <span className="dndev-json-key">{keyName}:</span>}
        <span className={cn('dndev-json-value', getValueColor(data))}>
          {formatValue(data)}
        </span>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="dndev-json-node">
        {keyName && <span className="dndev-json-key">{keyName}:</span>}
        <span className="dndev-json-value dndev-json-value-null">
          {isArray ? '[]' : '{}'}
        </span>
      </div>
    );
  }

  const items = isArray
    ? data
    : Object.entries(data as Record<string, unknown>);
  const count = translate(isArray ? 'jsonViewer.items' : 'jsonViewer.keys', {
    count: items.length,
  });
  const bracketOpen = isArray ? '[' : '{';
  const bracketClose = isArray ? ']' : '}';

  return (
    <div>
      <button
        type="button"
        className="dndev-json-toggle"
        aria-expanded={isExpanded}
        onClick={() => onToggle(path, !isExpanded)}
      >
        {keyName && <span className="dndev-json-key">{keyName}:</span>}
        <span className="dndev-json-bracket">{bracketOpen}</span>
        {isExpanded ? (
          <ChevronDown className="dndev-json-icon" />
        ) : (
          <ChevronRight className="dndev-json-icon" />
        )}
        {!isExpanded && (
          <span className="dndev-json-count">{count}</span>
        )}
        {!isExpanded && (
          <span className="dndev-json-bracket">{bracketClose}</span>
        )}
      </button>

      {isExpanded && (
        <div className="dndev-json-children">
          {items.map((item: unknown, index: number) => {
            const [itemKey, itemValue] = isArray
              ? [index, item]
              : (item as [string, unknown]);
            const itemPath = `${path}.${JSON.stringify(itemKey)}`;

            return (
              <JsonNode
                key={itemPath}
                data={itemValue}
                keyName={isArray ? undefined : String(itemKey)}
                depth={depth + 1}
                defaultDepth={defaultDepth}
                path={itemPath}
                initialNodes={initialNodes}
                onToggle={onToggle}
                toggledPaths={toggledPaths}
              />
            );
          })}
          <span className="dndev-json-bracket">{bracketClose}</span>
        </div>
      )}
    </div>
  );
};

/**
 * JSON Viewer - Interactive JSON display component
 *
 * Features:
 * - Collapsible objects and arrays
 * - Syntax highlighting (strings, numbers, booleans, null)
 * - Copy to clipboard
 * - Expand/collapse all
 * - Configurable default depth
 *
 * @component
 * @param props - JSON viewer props
 * @param props.data - JSON data to display
 * @param props.defaultDepth - Maximum depth to expand by default (default: 2)
 * @param props.showCopyButton - Show copy button (default: true)
 * @param props.className - Additional CSS classes
 * @param props.collapsed - Collapse all by default (default: false)
 *
 * @example
 * ```tsx
 * <JsonViewer data={{ name: 'John', age: 30 }} />
 *
 * <JsonViewer
 * data={complexObject}
 * defaultDepth={3}
 * showCopyButton={true}
 * />
 * ```
 */
const JsonViewer = ({
  data,
  defaultDepth = 2,
  showCopyButton = true,
  className,
  collapsed = false,
}: JsonViewerProps) => {
  const translate = useComponentTranslate();
  const [toggledPaths, setToggledPaths] = useState<Record<string, boolean>>({});
  const [initialNodes, setInitialNodes] = useState<InitialNodes>(
    collapsed ? 'none' : 'depth'
  );

  const handleToggle = (path: string, expanded: boolean) => {
    setToggledPaths((prev) => ({ ...prev, [path]: expanded }));
  };

  const showNodes = (nodes: InitialNodes) => {
    setInitialNodes(nodes);
    setToggledPaths({});
  };

  const handleCopy = async () => {
    try {
      const jsonString = JSON.stringify(data, copyValue, 2);
      await navigator.clipboard.writeText(jsonString);
    } catch (error) {
      if (process.env.NODE_ENV !== 'production') {
        console.error('Failed to copy JSON:', error);
      }
    }
  };

  return (
    <div className={cn('dndev-json-viewer', className)}>
      <div className="dndev-json-viewer-actions">
          <Button
            onClick={() => showNodes('all')}
            variant={BUTTON_VARIANT.GHOST}
            style={{ fontSize: 'var(--font-size-sm)' }}
          >
            {translate('jsonViewer.expandAll')}
          </Button>
          <Button
            onClick={() => showNodes('none')}
            variant={BUTTON_VARIANT.GHOST}
            style={{ fontSize: 'var(--font-size-sm)' }}
          >
            {translate('jsonViewer.collapseAll')}
          </Button>
          {showCopyButton && (
            <Button
              onClick={handleCopy}
              variant={BUTTON_VARIANT.GHOST}
              style={{ fontSize: 'var(--font-size-sm)' }}
              icon={Copy}
            >
              {translate('jsonViewer.copy')}
            </Button>
          )}
      </div>

      <div className="dndev-json-viewer-container" dir="ltr">
        <JsonNode
          data={data}
          depth={0}
          defaultDepth={defaultDepth}
          path="root"
          initialNodes={initialNodes}
          onToggle={handleToggle}
          toggledPaths={toggledPaths}
        />
      </div>
    </div>
  );
};

JsonViewer.displayName = 'JsonViewer';

export default JsonViewer;
