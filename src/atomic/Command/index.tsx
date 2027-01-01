'use client';

/**
 * @fileoverview Custom Command Component
 * @description Native command palette using our design system patterns
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { Search, X } from 'lucide-react';
import {
  useState,
  useEffect,
  useRef,
  useId,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../utils/helpers';
import { componentLabel, useComponentTranslate } from '../../utils/translator';
import Button, { BUTTON_VARIANT } from '../Button';
import { useCommandDialogClose } from '../CommandDialog';
import Input from '../Input';

/**
 * Command item interface
 */
export interface CommandItem {
  /** The main label text */
  label: string;
  /** Optional value (defaults to label) */
  value?: string;
  /** Optional description or path */
  description?: string;
  /** Optional icon */
  icon?: ReactNode;
  /** Optional right-side badge */
  badge?: ReactNode;
  /** Callback when selected */
  onSelect?: () => void;
  /** Keyboard shortcut hint */
  shortcut?: string;
  /** Whether the item is disabled */
  disabled?: boolean;
  /** Optional custom right-side slot */
  rightSlot?: ReactNode;
}

/** Group of related items in a Command palette. */
export interface CommandGroup {
  /** Group heading */
  heading?: string;
  /** List of items in the group */
  items: CommandItem[];
  /** Whether to show a separator before this group */
  separator?: boolean;
}

/** Props for the Command component -- searchable command palette. */
export interface CommandProps {
  /** Placeholder text for the search input (default: `dndev` `actions.searchPlaceholder`) */
  placeholder?: string;
  /** Message to show when no results found (default: `dndev` `messages.noResults`) */
  emptyMessage?: string;
  /** Groups of command items */
  groups?: CommandGroup[];
  /** Standalone command items (ungrouped) */
  items?: CommandItem[];
  /** Callback when close button is clicked */
  onClose?: () => void;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Custom Command component using our design system.
 * Pure React implementation with our interactive patterns.
 *
 * @component
 * @example
 * ```tsx
 * <Command
 *   groups={[
 *     {
 *       heading: 'Actions',
 *       items: [{ label: 'Copy', icon: <Copy />, onSelect: handleCopy }]
 *     }
 *   ]}
 * />
 * ```
 * @param {CommandProps} props - The props for the command component
 * @returns {JSX.Element} The rendered command palette
 */
const Command = ({
  placeholder: placeholderProp,
  emptyMessage: emptyMessageProp,
  groups = [],
  items = [],
  onClose: onCloseProp,
  className,
}: CommandProps) => {
  const translate = useComponentTranslate();
  const placeholder = componentLabel(translate, placeholderProp, 'actions.searchPlaceholder');
  const emptyMessage = componentLabel(translate, emptyMessageProp, 'messages.noResults');
  const contextClose = useCommandDialogClose();
  const onClose = onCloseProp ?? contextClose;

  const [search, setSearch] = useState('');
  const [highlighted, setHighlighted] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const commandId = useId();
  const listId = `${commandId}-list`;
  const getItemId = (index: number) => `${commandId}-item-${index}`;

  const query = search.toLowerCase();
  const matches = (item: CommandItem) =>
    item.label.toLowerCase().includes(query);
  const filteredGroups = groups
    .map((group) => ({ ...group, items: group.items.filter(matches) }))
    .filter((group) => group.items.length > 0);
  const filteredItems = items.filter(matches);
  const visibleItems = [
    ...filteredGroups.flatMap((group) => group.items),
    ...filteredItems,
  ];
  const isEnabled = (index: number) =>
    !!visibleItems[index] && !visibleItems[index].disabled;
  const selectedIndex = isEnabled(highlighted)
    ? highlighted
    : visibleItems.findIndex((item) => !item.disabled);

  const hasResults = visibleItems.length > 0;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const moveSelection = (step: 1 | -1) => {
    let next = selectedIndex + step;
    while (visibleItems[next]?.disabled) next += step;
    if (!isEnabled(next)) return;
    setHighlighted(next);
    document.getElementById(getItemId(next))?.scrollIntoView({ block: 'nearest' });
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!hasResults) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        moveSelection(1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        moveSelection(-1);
        break;
      case 'Enter':
        if (e.target instanceof HTMLButtonElement) break;
        e.preventDefault();
        visibleItems[selectedIndex]?.onSelect?.();
        break;
      case 'Escape':
        e.preventDefault();
        setSearch('');
        setHighlighted(-1);
        break;
    }
  };

  const renderItem = (item: CommandItem, itemIndex: number) => {
    const isSelected = itemIndex === selectedIndex;
    const iconOnly = !!item.icon && !item.label;

    return (
      <div
        key={item.value || item.label}
        className={cn('dndev-interactive', {
          'dndev-interactive-selected': isSelected,
        })}
        data-role="command-item"
        data-selected={isSelected}
        aria-label={iconOnly ? translate('command.item') : undefined}
        {...(iconOnly && { 'data-display': 'compact' })}
        {...(item.disabled && { 'aria-disabled': true, 'data-disabled': '' })}
        onClick={() => !item.disabled && item.onSelect?.()}
        onMouseEnter={() => !item.disabled && setHighlighted(itemIndex)}
        role="option"
        aria-selected={isSelected}
        id={getItemId(itemIndex)}
      >
        {item.icon}
        <span className="dndev-command-item-label">{item.label}</span>
        {item.description && (
          <span className="dndev-command-item-path">{item.description}</span>
        )}
        {item.badge}
        {item.shortcut && (
          <span className="dndev-command-shortcut">{item.shortcut}</span>
        )}
        {item.rightSlot}
      </div>
    );
  };

  let currentIndex = 0;

  return (
    <div
      className={cn('dndev-command dndev-floating', className)}
      onKeyDown={handleKeyDown}
    >
      <div className="dndev-command-input-wrapper">
        <Input
          ref={inputRef}
          type="text"
          icon={Search}
          placeholder={placeholder}
          value={search}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setSearch(e.target.value);
            setHighlighted(-1);
          }}
          aria-label={translate('search.ariaLabel')}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={true}
          aria-controls={listId}
          aria-activedescendant={
            selectedIndex >= 0 ? getItemId(selectedIndex) : undefined
          }
          className="dndev-command-input"
        />
        {onClose && (
          <Button
            variant={BUTTON_VARIANT.GHOST}
            icon={X}
            onClick={onClose}
            aria-label={translate('actions.close')}
            className="dndev-command-close-inline"
          />
        )}
      </div>

      <div
        className="dndev-command-list"
        role="listbox"
        id={listId}
      >
        {!hasResults && (
          <div className="dndev-command-empty">{emptyMessage}</div>
        )}

        {filteredGroups.map((group, groupIndex) => (
          <div key={group.heading || groupIndex}>
            {group.separator && groupIndex > 0 && (
              <div className="dndev-menu-separator" />
            )}
            <div className="dndev-command-group">
              {group.heading && (
                <div className="dndev-menu-label">{group.heading}</div>
              )}
              {group.items.map((item) => renderItem(item, currentIndex++))}
            </div>
          </div>
        ))}

        {filteredItems.length > 0 && (
          <div className="dndev-command-group">
            {filteredItems.map((item) => renderItem(item, currentIndex++))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Command;
