// packages/components/src/atomic/Table/fillViewport.ts

/**
 * @fileoverview DataTable `fillViewport`
 * @description The table's scroll area takes the height its page leaves it: the visible
 * height of the scroll container (the layout's main, else the document) minus what sits
 * above the table and under it. Set as `--table-fill-block-size` on `.dndev-table-wrapper`
 * (`data-fill`); Table.css applies it from 1024px only, so tablets and phones keep the
 * page scroll. Measured in the browser: the page's header, tabs and toolbar are rendered
 * by other components, out of CSS's reach.
 */

import { useLayoutEffect, type RefObject } from 'react';

/** Custom property the wrapper's desktop height cap reads (Table.css). */
export const FILL_BLOCK_SIZE_VAR = '--table-fill-block-size';

/** Nearest scrolling ancestor of `element`, else the document's scrolling element. */
function scrollContainerOf(element: HTMLElement): HTMLElement {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
  }
  return document.documentElement;
}

/** A computed length in px (`getComputedStyle` gives px; an unset value counts as 0). */
function px(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Height the wrapper may take so the page, scrolled to its top, ends with the table:
 * the scroll container's visible height (`clientHeight`: the layout already gives the
 * bottom ActionBar its room) minus the wrapper's top in the container's content and what
 * follows it: the DataTable's own content under the table (pagination), then each
 * ancestor's bottom margin, padding and border up to the container. Content placed after
 * the DataTable in the page is not counted: the page scrolls to it.
 *
 * @param wrapper - The table's scroll area (`.dndev-table-wrapper`)
 * @param root - The DataTable's outermost element
 */
export function fillBlockSize(wrapper: HTMLElement, root: HTMLElement): number {
  const container = scrollContainerOf(wrapper);
  const containerTop =
    container === document.documentElement
      ? 0
      : container.getBoundingClientRect().top + container.clientTop;
  const wrapperBox = wrapper.getBoundingClientRect();
  const top = wrapperBox.top - containerTop + container.scrollTop;
  let below = root.getBoundingClientRect().bottom - wrapperBox.bottom;
  for (
    let node: HTMLElement = root;
    node !== container && node.parentElement;
    node = node.parentElement
  ) {
    const parent = node.parentElement;
    const parentStyle = getComputedStyle(parent);
    below += px(getComputedStyle(node).marginBlockEnd) + px(parentStyle.paddingBlockEnd);
    // The container's border is outside its clientHeight.
    if (parent !== container) below += px(parentStyle.borderBlockEndWidth);
  }
  return Math.floor(container.clientHeight - top - below);
}

/**
 * Keeps `--table-fill-block-size` on the wrapper in `scope` (`.dndev-table-edit-scope`,
 * whose parent is the DataTable's root) while `enabled`: measured before paint, again
 * when the scroll container, the DataTable or an ancestor up to the container changes
 * size (window resize, ActionBar shown, an alert above the table, pagination).
 */
export function useFillViewport(
  scope: RefObject<HTMLDivElement | null>,
  enabled: boolean
): void {
  useLayoutEffect(() => {
    const element = scope.current;
    const wrapper = element?.querySelector<HTMLElement>(
      ':scope > .dndev-table-wrapper'
    );
    const root = element?.parentElement;
    if (!enabled || !wrapper || !root) return;
    const measure = () => {
      const size = `${fillBlockSize(wrapper, root)}px`;
      if (wrapper.style.getPropertyValue(FILL_BLOCK_SIZE_VAR) !== size)
        wrapper.style.setProperty(FILL_BLOCK_SIZE_VAR, size);
    };
    const container = scrollContainerOf(wrapper);
    // Next frame: the new size resizes the observed DataTable, never within the callback
    // (no ResizeObserver loop error).
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    for (let node: HTMLElement | null = root; node; node = node.parentElement) {
      observer.observe(node);
      if (node === container) break;
    }
    wrapper.setAttribute('data-fill', '');
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      wrapper.removeAttribute('data-fill');
      wrapper.style.removeProperty(FILL_BLOCK_SIZE_VAR);
    };
  }, [scope, enabled]);
}
